"""Train the modern native ZERO AI LM; data must already pass rights review."""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path

import sentencepiece as spm
import torch
from modern_model import ZeroAIModernLM


def read_tokens(data_dir: Path, tokenizer: spm.SentencePieceProcessor) -> torch.Tensor:
    files = sorted(data_dir.rglob("*.txt"))
    if not files:
        raise ValueError(f"No .txt files found in {data_dir}")
    ids = []
    for path in files:
        text = path.read_text(encoding="utf-8", errors="strict").strip()
        if text:
            ids.extend(tokenizer.encode(text, out_type=int))
            ids.append(tokenizer.eos_id())
    if len(ids) < 1024:
        raise ValueError("At least 1,024 subword tokens are required for a pilot run")
    return torch.tensor(ids, dtype=torch.long)


def batch(data, batch_size, block_size, device):
    starts = torch.randint(0, data.numel() - block_size - 1, (batch_size,))
    x = torch.stack([data[i:i + block_size] for i in starts])
    y = torch.stack([data[i + 1:i + block_size + 1] for i in starts])
    return x.to(device), y.to(device)


def save_checkpoint(path, model, optimizer, step, args, tokenizer_path):
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({
        "model_config": model.config,
        "model_state": model.state_dict(),
        "optimizer_state": optimizer.state_dict(),
        "step": step,
        "seed": args.seed,
        "tokenizer_model": str(tokenizer_path),
        "training_config": {key: (str(value) if isinstance(value, Path) else value)
                            for key, value in vars(args).items()},
        "from_scratch": True,
        "approved_for_inference": False,
    }, path)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--data-dir", type=Path, required=True)
    p.add_argument("--tokenizer", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--steps", type=int, default=1000)
    p.add_argument("--batch-size", type=int, default=4)
    p.add_argument("--block-size", type=int, default=512)
    p.add_argument("--dim", type=int, default=512)
    p.add_argument("--layers", type=int, default=8)
    p.add_argument("--heads", type=int, default=8)
    p.add_argument("--kv-heads", type=int, default=2)
    p.add_argument("--grad-accum", type=int, default=8)
    p.add_argument("--learning-rate", type=float, default=3e-4)
    p.add_argument("--weight-decay", type=float, default=0.1)
    p.add_argument("--save-every", type=int, default=250)
    p.add_argument("--resume", type=Path)
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args()
    if min(args.steps, args.batch_size, args.grad_accum, args.save_every) < 1:
        p.error("steps, batch-size, grad-accum and save-every must be positive")
    if not args.tokenizer.is_file():
        p.error("Tokenizer model file does not exist")
    random.seed(args.seed)
    torch.manual_seed(args.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    tokenizer = spm.SentencePieceProcessor(model_file=str(args.tokenizer))
    data = read_tokens(args.data_dir, tokenizer)
    model = ZeroAIModernLM(
        vocab_size=tokenizer.get_piece_size(), block_size=args.block_size, dim=args.dim,
        layers=args.layers, heads=args.heads, kv_heads=args.kv_heads
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate,
                                  weight_decay=args.weight_decay, betas=(0.9, 0.95))
    start_step = 0
    if args.resume:
        state = torch.load(args.resume, map_location=device, weights_only=False)
        if state.get("tokenizer_model") != str(args.tokenizer):
            raise ValueError("Resume checkpoint tokenizer path does not match")
        if state.get("model_config") != model.config:
            raise ValueError("Resume checkpoint model configuration does not match")
        model.load_state_dict(state["model_state"])
        optimizer.load_state_dict(state["optimizer_state"])
        start_step = int(state["step"])
    amp_enabled = device.type == "cuda"
    amp_dtype = torch.bfloat16 if amp_enabled and torch.cuda.is_bf16_supported() else torch.float16
    scaler = torch.amp.GradScaler("cuda", enabled=amp_enabled and amp_dtype == torch.float16)
    model.train()
    for step in range(start_step + 1, start_step + args.steps + 1):
        optimizer.zero_grad(set_to_none=True)
        losses = []
        for _ in range(args.grad_accum):
            x, y = batch(data, args.batch_size, args.block_size, device)
            with torch.autocast(device_type=device.type, dtype=amp_dtype, enabled=amp_enabled):
                _, loss = model(x, y)
                loss = loss / args.grad_accum
            scaler.scale(loss).backward()
            losses.append(float(loss.detach()) * args.grad_accum)
        scaler.unscale_(optimizer)
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scaler.step(optimizer)
        scaler.update()
        if step == 1 or step % 25 == 0:
            print(json.dumps({"step": step, "loss": round(sum(losses) / len(losses), 5),
                              "tokens_seen": step * args.batch_size * args.grad_accum * args.block_size,
                              "device": str(device)}))
        if step % args.save_every == 0 or step == start_step + args.steps:
            save_checkpoint(args.output, model, optimizer, step, args, args.tokenizer)
    print(f"Saved unapproved research checkpoint: {args.output}")


if __name__ == "__main__":
    main()
