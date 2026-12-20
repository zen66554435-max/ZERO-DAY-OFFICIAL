#!/usr/bin/env python3
"""Evaluate lexical retrieval against a small, reviewable bilingual fixture."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "retrieval"))
from lexical import search

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chunks", type=Path, default=ROOT / "data/processed/chunks.jsonl")
    parser.add_argument("--cases", type=Path, default=ROOT / "data/eval/retrieval_cases.json")
    parser.add_argument("--k", type=int, default=5)
    args = parser.parse_args()
    records = [json.loads(x) for x in args.chunks.read_text(encoding="utf-8").splitlines() if x.strip()]
    cases = json.loads(args.cases.read_text(encoding="utf-8"))
    hits = 0
    for case in cases:
        results = search(case["query"], records, args.k)
        ok = any(case["expected_source_contains"].casefold() in row["source"].casefold() for row in results)
        hits += int(ok)
        print(f"{'PASS' if ok else 'FAIL'} {case['id']}: {len(results)} results")
    recall = hits / len(cases) if cases else 0.0
    print(f"Recall@{args.k}: {hits}/{len(cases)} = {recall:.3f}")
    if not cases or hits != len(cases):
        raise SystemExit(1)

if __name__ == "__main__":
    main()
