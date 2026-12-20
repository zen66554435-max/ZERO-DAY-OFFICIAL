"""Train ZERO AI's native Transformer from random initialization on local text."""
from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

import torch

try:
    from .config import ModelConfig
    from .tokenizer import ByteTokenizer
    from .transformer import ZeroAITransformer
except ImportError:  # direct execution: python zero-ai/native/train.py
    from config import ModelConfig
    from tokenizer import ByteTokenizer
    from transformer import ZeroAITransformer


def load_corpus(data_dir: Path) -> list[int]:
    tokenizer = ByteTokenizer()
    files = sorted(data_dir.rglob("*.txt"))
    if not files:
        raise SystemExit(f"No .txt training files found under {data_dir}")
    tokens: list[int] = []
    for path in files:
        text = path.read_text(encoding="utf-8", errors="strict")
        if text.strip():
            tokens.extend(tokenizer.encode(text))
    if len(tokens) < 32:
        raise SystemExit("Training corpus is too small: provide at least 32 tokens.")
    return tokens


def get_batch(data: torch.Tensor, batch_size: int, block_size: int, device: torch.device):
    if data.numel() <= block_size + 1:
        raise ValueError("Corpus must contain more tokens than block_size + 1")
    starts = torch.randint(data.numel() - block_size - 1, (batch_size,))
    x = torch.stack([data[i:i + block_size] for i in starts])
    y = torch.stack([data[i + 1:i + block_size + 1] for i in starts])
    return x.to(device), y.to(device)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--steps", type=int, default=2000)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--block-size", type=int, default=128)
    parser.add_argument("--embedding-size", type=int, default=128)
    parser.add_argument("--heads", type=int, default=4)
    parser.add_argument("--layers", type=int, default=4)
    args = parser.parse_args()
    if args.steps < 1 or args.batch_size < 1:
        parser.error("--steps and --batch-size must be positive")

    random.seed(args.seed)
    torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    tokens = load_corpus(args.data_dir)
    config = ModelConfig(
        block_size=args.block_size, n_embd=args.embedding_size,
        n_head=args.heads, n_layer=args.layers
    )
    config.validate()
    data = torch.tensor(tokens, dtype=torch.long)
    model = ZeroAITransformer(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)

    model.train()
    for step in range(1, args.steps + 1):
        x, y = get_batch(data, args.batch_size, config.block_size, device)
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step == 1 or step % 100 == 0 or step == args.steps:
            print(json.dumps({"step": step, "loss": round(float(loss.item()), 5),
                              "device": str(device)}))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"config": config.__dict__, "model_state": model.cpu().state_dict(),
                "training": {"steps": args.steps, "seed": args.seed,
                             "corpus_tokens": len(tokens), "from_scratch": True}}, args.output)
    print(f"Saved local checkpoint: {args.output}")


if __name__ == "__main__":
    main()
