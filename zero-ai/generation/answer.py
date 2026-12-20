#!/usr/bin/env python3
"""Answer questions with retrieved ZERO AI knowledge and a local Ollama model."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from ollama_adapter import generate
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "retrieval"))
from search_vector import search


def answer(question: str, index: Path, metadata: Path, model: str, limit: int = 5) -> dict:
    contexts = search(\n        question, index, metadata,\n        model_name="intfloat/multilingual-e5-small", limit=limit\n    )
    if not contexts:
        return {
            "answer": "لا توجد معلومات مسترجعة كافية للإجابة من قاعدة المعرفة. / No relevant knowledge was retrieved.",
            "sources": [],
            "model": model,
        }
    response = generate(question, contexts, model=model)
    sources = list(dict.fromkeys(str(item["source"]) for item in contexts))
    return {"answer": response, "sources": sources, "model": model}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("question")
    parser.add_argument("--index", type=Path, default=Path("zero-ai/indexes/knowledge.faiss"))
    parser.add_argument("--metadata", type=Path, default=Path("zero-ai/indexes/metadata.jsonl"))
    parser.add_argument("--model", default="qwen2.5:1.5b")
    parser.add_argument("--limit", type=int, default=5)
    args = parser.parse_args()
    result = answer(args.question, args.index, args.metadata, args.model, args.limit)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
