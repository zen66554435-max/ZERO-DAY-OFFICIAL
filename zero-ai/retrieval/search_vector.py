#!/usr/bin/env python3
"""Query a previously built bilingual FAISS index."""
from __future__ import annotations
import argparse, json
from pathlib import Path

def search(query: str, index_path: Path, metadata_path: Path, model_name: str, limit: int = 5) -> list[dict]:
    import faiss
    from sentence_transformers import SentenceTransformer
    index = faiss.read_index(str(index_path))
    rows = [json.loads(line) for line in metadata_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    model = SentenceTransformer(model_name, device="cpu")
    vector = model.encode(["query: " + query], normalize_embeddings=True, convert_to_numpy=True)
    scores, ids = index.search(vector.astype("float32"), min(limit, len(rows)))
    return [{"score": float(score), **rows[int(idx)]} for score, idx in zip(scores[0], ids[0]) if idx >= 0]

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("--index", type=Path, default=Path("zero-ai/indexes/knowledge.faiss"))
    parser.add_argument("--metadata", type=Path, default=Path("zero-ai/indexes/metadata.jsonl"))
    parser.add_argument("--model", default="intfloat/multilingual-e5-small")
    parser.add_argument("--limit", type=int, default=5)
    args = parser.parse_args()
    for row in search(args.query, args.index, args.metadata, args.model, args.limit):
        print(json.dumps(row, ensure_ascii=False))

if __name__ == "__main__":
    main()
