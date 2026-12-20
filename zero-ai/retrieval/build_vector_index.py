#!/usr/bin/env python3
"""Build a local multilingual E5 + FAISS index from ingestion JSONL."""
from __future__ import annotations
import argparse, json
from pathlib import Path

MODEL_NAME = "intfloat/multilingual-e5-small"

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chunks", type=Path, default=Path("zero-ai/data/processed/chunks.jsonl"))
    parser.add_argument("--index", type=Path, default=Path("zero-ai/indexes/knowledge.faiss"))
    parser.add_argument("--metadata", type=Path, default=Path("zero-ai/indexes/metadata.jsonl"))
    parser.add_argument("--model", default=MODEL_NAME)
    args = parser.parse_args()
    try:
        import faiss
        import numpy as np
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise SystemExit("Install optional dependencies: pip install -r zero-ai/requirements-rag.txt") from exc
    if not args.chunks.is_file():
        raise SystemExit(f"Missing corpus: {args.chunks}. Run build_corpus.py first.")
    records = [json.loads(line) for line in args.chunks.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not records:
        raise SystemExit("Corpus is empty; refusing to create an empty vector index.")
    model = SentenceTransformer(args.model, device="cpu")
    passages = ["passage: " + row["text"] for row in records]
    vectors = model.encode(passages, normalize_embeddings=True, convert_to_numpy=True, show_progress_bar=True)
    vectors = np.asarray(vectors, dtype="float32")
    index = faiss.IndexFlatIP(vectors.shape[1])
    index.add(vectors)
    args.index.parent.mkdir(parents=True, exist_ok=True)
    args.metadata.parent.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(args.index))
    with args.metadata.open("w", encoding="utf-8") as handle:
        for row in records:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"Indexed {len(records)} chunks with {args.model}; dimension={vectors.shape[1]}")

if __name__ == "__main__":
    main()
