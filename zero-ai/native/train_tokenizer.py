"""Train a bilingual SentencePiece BPE tokenizer from approved training text only."""
from __future__ import annotations

import argparse
from pathlib import Path
import sentencepiece as spm


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument("--model-prefix", type=Path, required=True)
    parser.add_argument("--vocab-size", type=int, default=32000)
    args = parser.parse_args()
    if args.vocab_size < 512:
        parser.error("--vocab-size must be at least 512 for bilingual subword coverage")
    files = sorted(args.data_dir.rglob("*.txt"))
    if not files:
        parser.error(f"No training text found under {args.data_dir}")
    args.model_prefix.parent.mkdir(parents=True, exist_ok=True)
    spm.SentencePieceTrainer.train(
        input=[str(p) for p in files],
        model_prefix=str(args.model_prefix),
        model_type="bpe",
        vocab_size=args.vocab_size,
        character_coverage=0.9999,
        byte_fallback=True,
        pad_id=0,
        unk_id=1,
        bos_id=2,
        eos_id=3,
        shuffle_input_sentence=True,
        input_sentence_size=0,
        num_threads=4,
        hard_vocab_limit=False,
        user_defined_symbols=["<|user|>", "<|assistant|>", "<|system|>"],
    )
    print(f"Tokenizer written: {args.model_prefix}.model and .vocab")


if __name__ == "__main__":
    main()
