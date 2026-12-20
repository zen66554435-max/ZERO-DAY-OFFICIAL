"""Generate text with a locally trained ZERO AI native checkpoint."""
from __future__ import annotations

import argparse
from pathlib import Path

import torch

try:
    from .config import ModelConfig
    from .tokenizer import BOS, ByteTokenizer
    from .transformer import ZeroAITransformer
except ImportError:  # direct execution: python zero-ai/native/generate.py
    from config import ModelConfig
    from tokenizer import BOS, ByteTokenizer
    from transformer import ZeroAITransformer


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--max-new-tokens", type=int, default=120)
    parser.add_argument("--temperature", type=float, default=0.8)
    args = parser.parse_args()
    if not args.checkpoint.is_file():
        parser.error(f"Checkpoint not found: {args.checkpoint}")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    payload = torch.load(args.checkpoint, map_location=device, weights_only=False)
    config = ModelConfig(**payload["config"])
    model = ZeroAITransformer(config).to(device)
    model.load_state_dict(payload["model_state"])
    tokenizer = ByteTokenizer()
    prompt_ids = tokenizer.encode(args.prompt, add_special_tokens=False) or [BOS]
    input_ids = torch.tensor([prompt_ids], dtype=torch.long, device=device)
    output = model.generate(input_ids, max_new_tokens=args.max_new_tokens,
                            temperature=args.temperature)
    print(tokenizer.decode(output[0].tolist()))


if __name__ == "__main__":
    main()
