"""Modern decoder-only Transformer blocks for ZERO AI, initialized from scratch.

Architecture: RMSNorm, RoPE, grouped-query attention, SwiGLU and SDPA.
No pretrained weights or external inference services are used.
"""
from __future__ import annotations

import math
import torch
from torch import nn
from torch.nn import functional as F


class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.weight = nn.Parameter(torch.ones(dim))
        self.eps = eps

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        norm = x.float().pow(2).mean(dim=-1, keepdim=True)
        return (x * torch.rsqrt(norm + self.eps).to(x.dtype)) * self.weight


def apply_rope(x: torch.Tensor, positions: torch.Tensor, theta: float = 10000.0):
    """Apply rotary position embeddings to [batch, heads, sequence, head_dim]."""
    dim = x.size(-1)
    if dim % 2:
        raise ValueError("RoPE requires an even attention head dimension")
    inv_freq = 1.0 / (theta ** (torch.arange(0, dim, 2, device=x.device).float() / dim))
    angles = positions.float()[:, None] * inv_freq[None, :]
    cos = angles.cos()[None, None, :, :].to(x.dtype)
    sin = angles.sin()[None, None, :, :].to(x.dtype)
    first, second = x[..., 0::2], x[..., 1::2]
    rotated = torch.stack((first * cos - second * sin, first * sin + second * cos), dim=-1)
    return rotated.flatten(-2)


class GroupedQueryAttention(nn.Module):
    def __init__(self, dim: int, heads: int, kv_heads: int, dropout: float):
        super().__init__()
        if dim % heads or heads % kv_heads:
            raise ValueError("dim must divide heads and heads must divide evenly into kv_heads")
        self.heads, self.kv_heads = heads, kv_heads
        self.head_dim = dim // heads
        self.dropout = dropout
        self.q_proj = nn.Linear(dim, heads * self.head_dim, bias=False)
        self.k_proj = nn.Linear(dim, kv_heads * self.head_dim, bias=False)
        self.v_proj = nn.Linear(dim, kv_heads * self.head_dim, bias=False)
        self.out_proj = nn.Linear(dim, dim, bias=False)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        batch, length, dim = x.shape
        q = self.q_proj(x).view(batch, length, self.heads, self.head_dim).transpose(1, 2)
        k = self.k_proj(x).view(batch, length, self.kv_heads, self.head_dim).transpose(1, 2)
        v = self.v_proj(x).view(batch, length, self.kv_heads, self.head_dim).transpose(1, 2)
        positions = torch.arange(length, device=x.device)
        q, k = apply_rope(q, positions), apply_rope(k, positions)
        if self.kv_heads != self.heads:
            repeats = self.heads // self.kv_heads
            k = k.repeat_interleave(repeats, dim=1)
            v = v.repeat_interleave(repeats, dim=1)
        attended = F.scaled_dot_product_attention(
            q, k, v, dropout_p=self.dropout if self.training else 0.0, is_causal=True
        )
        attended = attended.transpose(1, 2).contiguous().view(batch, length, dim)
        return self.out_proj(attended)


class SwiGLU(nn.Module):
    def __init__(self, dim: int, hidden_dim: int):
        super().__init__()
        self.gate = nn.Linear(dim, hidden_dim, bias=False)
        self.value = nn.Linear(dim, hidden_dim, bias=False)
        self.out = nn.Linear(hidden_dim, dim, bias=False)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.out(F.silu(self.gate(x)) * self.value(x))


class DecoderBlock(nn.Module):
    def __init__(self, dim: int, heads: int, kv_heads: int, dropout: float):
        super().__init__()
        hidden = int((8 * dim / 3 + 255) // 256 * 256)
        self.attn_norm = RMSNorm(dim)
        self.attn = GroupedQueryAttention(dim, heads, kv_heads, dropout)
        self.mlp_norm = RMSNorm(dim)
        self.mlp = SwiGLU(dim, hidden)
        self.dropout = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x + self.dropout(self.attn(self.attn_norm(x)))
        return x + self.dropout(self.mlp(self.mlp_norm(x)))


class ZeroAIModernLM(nn.Module):
    """Native causal LM; all parameters are initialized randomly."""
    def __init__(self, vocab_size: int, block_size: int = 512, dim: int = 512,
                 layers: int = 8, heads: int = 8, kv_heads: int = 2,
                 dropout: float = 0.0):
        super().__init__()
        if vocab_size < 16 or block_size < 8 or layers < 1:
            raise ValueError("Invalid vocabulary, context, or layer count")
        if dim % heads or (dim // heads) % 2:
            raise ValueError("dim/heads must be an even integer")
        if heads % kv_heads:
            raise ValueError("heads must be divisible by kv_heads")
        self.config = dict(vocab_size=vocab_size, block_size=block_size, dim=dim,
                           layers=layers, heads=heads, kv_heads=kv_heads, dropout=dropout)
        self.embedding = nn.Embedding(vocab_size, dim)
        self.blocks = nn.ModuleList([
            DecoderBlock(dim, heads, kv_heads, dropout) for _ in range(layers)
        ])
        self.norm = RMSNorm(dim)
        self.lm_head = nn.Linear(dim, vocab_size, bias=False)
        self.lm_head.weight = self.embedding.weight
        self.apply(self._init_weights)

    @staticmethod
    def _init_weights(module: nn.Module):
        if isinstance(module, nn.Linear):
            nn.init.normal_(module.weight, mean=0.0, std=0.02)
        elif isinstance(module, nn.Embedding):
            nn.init.normal_(module.weight, mean=0.0, std=0.02)

    def forward(self, input_ids: torch.Tensor, targets: torch.Tensor | None = None):
        if input_ids.size(1) > self.config["block_size"]:
            raise ValueError("Sequence exceeds block_size")
        x = self.embedding(input_ids)
        for block in self.blocks:
            x = block(x)
        logits = self.lm_head(self.norm(x))
        loss = None
        if targets is not None:
            loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
        return logits, loss

    @torch.inference_mode()
    def generate(self, input_ids: torch.Tensor, max_new_tokens: int = 128,
                 temperature: float = 0.8, top_k: int = 40):
        if temperature <= 0:
            raise ValueError("temperature must be positive")
        self.eval()
        for _ in range(max_new_tokens):
            context = input_ids[:, -self.config["block_size"]:]
            logits, _ = self(context)
            logits = logits[:, -1, :] / temperature
            if top_k > 0:
                k = min(top_k, logits.size(-1))
                cutoff = torch.topk(logits, k).values[:, -1, None]
                logits = logits.masked_fill(logits < cutoff, float("-inf"))
            next_id = torch.multinomial(torch.softmax(logits, dim=-1), 1)
            input_ids = torch.cat((input_ids, next_id), dim=1)
        return input_ids
