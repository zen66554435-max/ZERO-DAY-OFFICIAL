#!/usr/bin/env python3
"""Prepare a provenance-checked ZERO AI dataset from an explicit JSONL manifest.

Manifest rows must contain: path, source, license, rights_confirmed,
model_training_allowed, and language (ar or en). Files are read only from
--input-root. No repository crawl or network download is performed.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import random
import re
import unicodedata
from collections import Counter
from pathlib import Path

ALLOWED_LANGUAGES = {"ar", "en"}
MAX_SOURCE_BYTES = 5_000_000
DEFAULT_CHUNK_CHARS = 2400
DEFAULT_OVERLAP_CHARS = 200
SECRET_PATTERNS = [
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"(?i)\b(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*['\"][^'\"\n]{12,}"),
    re.compile(r"(?i)\b(?:password|passwd)\s*[:=]\s*['\"][^'\"\n]{6,}"),
]
PII_PATTERNS = [
    re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.I),
    re.compile(r"(?<!\w)(?:\+?\d[\d .()/-]{7,}\d)(?!\w)"),
]


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    return "\n".join(line.rstrip() for line in text.split("\n")).strip()


def split_chunks(text: str, size: int, overlap: int) -> list[str]:
    if size < 300 or overlap < 0 or overlap >= size:
        raise ValueError("Invalid chunk size/overlap")
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            boundary = text.rfind("\n", start + size // 2, end)
            if boundary == -1:
                boundary = text.rfind(" ", start + size // 2, end)
            if boundary > start:
                end = boundary
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def load_manifest(path: Path) -> list[dict]:
    rows = []
    with path.open(encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on manifest line {line_no}: {exc}") from exc
            required = {"path", "source", "license", "rights_confirmed",
                        "model_training_allowed", "language"}
            missing = required - row.keys()
            if missing:
                raise ValueError(f"Manifest line {line_no} missing: {', '.join(sorted(missing))}")
            rows.append(row)
    return rows


def prepare(input_root: Path, manifest: Path, output: Path, seed: int,
            chunk_chars: int, overlap_chars: int) -> dict:
    input_root = input_root.resolve()
    output = output.resolve()
    accepted, rejected = [], []
    seen_docs, seen_chunks = set(), set()

    for index, row in enumerate(load_manifest(manifest), 1):
        rel = Path(str(row["path"]))
        if rel.is_absolute() or ".." in rel.parts:
            rejected.append({"row": index, "reason": "path_outside_input_root"})
            continue
        source_path = (input_root / rel).resolve()
        if input_root not in source_path.parents or not source_path.is_file():
            rejected.append({"row": index, "reason": "missing_or_outside_input_root"})
            continue
        if row["rights_confirmed"] is not True or row["model_training_allowed"] is not True:
            rejected.append({"row": index, "reason": "training_rights_not_confirmed"})
            continue
        language = str(row["language"]).lower()
        if language not in ALLOWED_LANGUAGES:
            rejected.append({"row": index, "reason": "unsupported_or_unspecified_language"})
            continue
        if not str(row["source"]).strip() or not str(row["license"]).strip():
            rejected.append({"row": index, "reason": "missing_provenance_or_license"})
            continue
        if source_path.stat().st_size > MAX_SOURCE_BYTES:
            rejected.append({"row": index, "reason": "source_too_large"})
            continue
        try:
            text = normalize(source_path.read_text(encoding="utf-8-sig", errors="strict"))
        except (OSError, UnicodeError):
            rejected.append({"row": index, "reason": "not_valid_utf8"})
            continue
        if not text:
            rejected.append({"row": index, "reason": "empty"})
            continue
        if any(pattern.search(text) for pattern in SECRET_PATTERNS):
            rejected.append({"row": index, "reason": "possible_secret_detected"})
            continue
        if any(pattern.search(text) for pattern in PII_PATTERNS):
            rejected.append({"row": index, "reason": "possible_personal_data_detected"})
            continue
        doc_hash = digest(text)
        if doc_hash in seen_docs:
            rejected.append({"row": index, "reason": "duplicate_document"})
            continue
        seen_docs.add(doc_hash)
        for chunk_no, chunk in enumerate(split_chunks(text, chunk_chars, overlap_chars)):
            chunk_hash = digest(chunk)
            if chunk_hash in seen_chunks:
                continue
            seen_chunks.add(chunk_hash)
            accepted.append({
                "id": chunk_hash,
                "source": str(row["source"]),
                "license": str(row["license"]),
                "language": language,
                "document_sha256": doc_hash,
                "chunk_index": chunk_no,
                "text": chunk,
            })

    if not accepted:
        raise ValueError("No eligible training text. Add reviewed sources and explicitly confirm training rights.")

    # Split by source-document hash to prevent near-identical chunks crossing splits.
    docs = sorted({item["document_sha256"] for item in accepted})
    if len(docs) < 3:
        raise ValueError("At least 3 distinct approved documents are required for train/validation/test splits.")
    random.Random(seed).shuffle(docs)
    test_count = max(1, round(len(docs) * 0.05))
    validation_count = max(1, round(len(docs) * 0.05))
    train_count = len(docs) - validation_count - test_count
    if train_count < 1:
        raise ValueError("Not enough documents to create non-empty train/validation/test splits.")
    split_by_doc = {}
    for i, doc in enumerate(docs):
        split_by_doc[doc] = (
            "train" if i < train_count else
            "validation" if i < train_count + validation_count else
            "test"
        )

    for split in ("train", "validation", "test"):
        records = [x for x in accepted if split_by_doc[x["document_sha256"]] == split]
        if not records:
            raise ValueError(f"Split '{split}' is empty; add more approved documents.")
        folder = output / split
        folder.mkdir(parents=True, exist_ok=True)
        with (folder / "dataset.jsonl").open("w", encoding="utf-8") as handle:
            for record in records:
                handle.write(json.dumps(record, ensure_ascii=False) + "\n")
        for lang in sorted(ALLOWED_LANGUAGES):
            lang_records = [x for x in records if x["language"] == lang]
            if lang_records:
                (folder / f"{lang}.txt").write_text(
                    "\n\n".join(x["text"] for x in lang_records) + "\n", encoding="utf-8"
                )

    report = {
        "dataset": "ZERO AI",
        "manifest": str(manifest),
        "seed": seed,
        "documents_accepted": len(docs),
        "chunks_accepted": len(accepted),
        "rejected_rows": rejected,
        "splits": {
            split: {
                "chunks": sum(1 for x in accepted if split_by_doc[x["document_sha256"]] == split),
                "languages": dict(Counter(x["language"] for x in accepted
                                           if split_by_doc[x["document_sha256"]] == split)),
            }
            for split in ("train", "validation", "test")
        },
        "note": "Review provenance and licensing independently. Automated checks do not grant rights or guarantee PII removal.",
    }
    output.mkdir(parents=True, exist_ok=True)
    (output / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--chunk-chars", type=int, default=DEFAULT_CHUNK_CHARS)
    parser.add_argument("--overlap-chars", type=int, default=DEFAULT_OVERLAP_CHARS)
    args = parser.parse_args()
    report = prepare(args.input_root, args.manifest, args.output, args.seed,
                     args.chunk_chars, args.overlap_chars)
    print(json.dumps({k: v for k, v in report.items() if k != "rejected_rows"},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
