"""Evaluate a ZERO AI checkpoint on a held-out local text split."""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path

import torch

try:
    from .config import ModelConfig
    from .tokenizer import ByteTokenizer
    from .transformer import ZeroAITransformer
except ImportError:
    from config import ModelConfig
    from tokenizer import ByteTokenizer
    from transformer import ZeroAITransformer


def load_tokens(data_dir: Path) -> list[int]:
    tokenizer = ByteTokenizer()
    files = sorted(data_dir.rglob("*.txt"))
    if not files:
        raise SystemExit(f"No .txt evaluation files found under {data_dir}")
    tokens: list[int] = []
    for path in files:
        text = path.read_text(encoding="utf-8", errors="strict")
        if text.strip():
            tokens.extend(tokenizer.encode(text))
    return tokens


@torch.inference_mode()
def evaluate(model: ZeroAITransformer, tokens: list[int], batch_size: int,
             batches: int, seed: int, device: torch.device) -> float:
    data = torch.tensor(tokens, dtype=torch.long)
    block_size = model.config.block_size
    if data.numel() <= block_size + 1:
        raise ValueError("Held-out split must contain more than block_size + 1 tokens")
    generator = torch.Generator().manual_seed(seed)
    losses = []
    model.eval()
    for _ in range(batches):
        starts = torch.randint(data.numel() - block_size - 1, (batch_size,), generator=generator)
        x = torch.stack([data[i:i + block_size] for i in starts]).to(device)
        y = torch.stack([data[i + 1:i + block_size + 1] for i in starts]).to(device)
        _, loss = model(x, y)
        losses.append(float(loss.item()))
    return sum(losses) / len(losses)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--data-dir", type=Path, required=True,
                        help="Held-out validation or test split; never use training files here.")
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--batches", type=int, default=20)
    parser.add_argument("--seed", type=int, default=123)
    args = parser.parse_args()
    if args.batch_size < 1 or args.batches < 1:
        parser.error("--batch-size and --batches must be positive")
    if not args.checkpoint.is_file():
        parser.error(f"Checkpoint not found: {args.checkpoint}")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    payload = torch.load(args.checkpoint, map_location=device, weights_only=True)
    config = ModelConfig(**payload["config"])
    config.validate()
    model = ZeroAITransformer(config).to(device)
    model.load_state_dict(payload["model_state"])
    loss = evaluate(model, load_tokens(args.data_dir), args.batch_size,
                    args.batches, args.seed, device)
    print(json.dumps({
        "model": "ZERO AI native",
        "checkpoint_training_steps": payload.get("training", {}).get("steps", 0),
        "split": args.data_dir.name,
        "tokens": len(load_tokens(args.data_dir)),
        "mean_cross_entropy": round(loss, 6),
        "perplexity": round(math.exp(min(loss, 20)), 6),
        "device": str(device),
        "note": "Loss/perplexity are diagnostics, not proof of assistant quality or bilingual capability."
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
