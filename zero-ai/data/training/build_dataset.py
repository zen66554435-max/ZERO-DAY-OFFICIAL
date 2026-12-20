"""Validate provenance and build deterministic train/validation/test text splits."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path, PurePosixPath

MAX_FILE_BYTES = 5_000_000
MIN_DOCUMENT_CHARS = 100
SPLIT_BUCKETS = {"train": 80, "validation": 10, "test": 10}
SECRET_PATTERNS = [
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"(?i)\b(?:api[_-]?key|secret|access[_-]?token|password)\s*[:=]\s*['\"][^'\"]{8,}"),
    re.compile(r"(?i)\b(?:gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,})\b"),
]


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_manifest(path: Path) -> dict[str, dict]:
    records: dict[str, dict] = {}
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        try:
            item = json.loads(line)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid JSON in manifest line {line_number}: {exc}") from exc
        required = {"path", "source", "license", "rights_confirmed", "language"}
        if not isinstance(item, dict) or not required.issubset(item):
            raise ValueError(f"Manifest line {line_number} must include {sorted(required)}")
        relative = item["path"]
        if not isinstance(relative, str) or not relative or "\\" in relative:
            raise ValueError(f"Invalid path on manifest line {line_number}")
        pure = PurePosixPath(relative)
        if pure.is_absolute() or any(part in ("", ".", "..") for part in pure.parts):
            raise ValueError(f"Unsafe path on manifest line {line_number}: {relative}")
        if relative in records:
            raise ValueError(f"Duplicate manifest path: {relative}")
        if not all(isinstance(item[k], str) and item[k].strip() for k in ("source", "license")):
            raise ValueError(f"Missing source/license on manifest line {line_number}")
        if item["rights_confirmed"] is not True:
            raise ValueError(f"Training rights are not confirmed for {relative}")
        if item["language"] not in {"ar", "en", "mixed"}:
            raise ValueError(f"Unsupported language label for {relative}")
        records[relative] = item
    return records


def split_for(relative_path: str, content_hash: str, seed: str) -> str:
    bucket = int(hashlib.sha256(f"{seed}:{relative_path}:{content_hash}".encode()).hexdigest()[:8], 16) % 100
    if bucket < SPLIT_BUCKETS["train"]:
        return "train"
    if bucket < SPLIT_BUCKETS["train"] + SPLIT_BUCKETS["validation"]:
        return "validation"
    return "test"


def build_dataset(raw_dir: Path, manifest_path: Path, output_dir: Path, seed: str = "zero-ai-v1") -> dict:
    raw_dir = raw_dir.resolve()
    manifest = load_manifest(manifest_path)
    if not raw_dir.is_dir():
        raise ValueError(f"Raw data directory does not exist: {raw_dir}")

    discovered = {
        p.relative_to(raw_dir).as_posix()
        for p in raw_dir.rglob("*") if p.is_file()
    }
    unmanifested = sorted(discovered - set(manifest))
    missing = sorted(set(manifest) - discovered)
    if unmanifested:
        raise ValueError(f"Unmanifested files found under raw directory: {unmanifested[:10]}")
    if missing:
        raise ValueError(f"Manifest references missing files: {missing[:10]}")

    output_dir.mkdir(parents=True, exist_ok=True)
    for split in SPLIT_BUCKETS:
        split_dir = output_dir / split
        split_dir.mkdir(parents=True, exist_ok=True)
        for old in split_dir.glob("*.txt"):
            old.unlink()

    seen_hashes: set[str] = set()
    stats = {name: {"documents": 0, "characters": 0, "languages": Counter()} for name in SPLIT_BUCKETS}
    source_report = []
    for relative in sorted(manifest):
        path = (raw_dir / relative).resolve()
        if raw_dir not in path.parents:
            raise ValueError(f"Path escapes raw directory: {relative}")
        if path.stat().st_size > MAX_FILE_BYTES:
            raise ValueError(f"File exceeds {MAX_FILE_BYTES} bytes: {relative}")
        raw = path.read_bytes()
        if b"\x00" in raw:
            raise ValueError(f"Binary file rejected: {relative}")
        text = raw.decode("utf-8-sig", errors="strict")
        text = "\n".join(line.rstrip() for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")).strip()
        if len(text) < MIN_DOCUMENT_CHARS:
            raise ValueError(f"Document is too short (<{MIN_DOCUMENT_CHARS} chars): {relative}")
        if any(pattern.search(text) for pattern in SECRET_PATTERNS):
            raise ValueError(f"Potential secret detected; rejected: {relative}")
        content_hash = digest(text.encode("utf-8"))
        if content_hash in seen_hashes:
            raise ValueError(f"Duplicate document rejected: {relative}")
        seen_hashes.add(content_hash)

        split = split_for(relative, content_hash, seed)
        output_name = hashlib.sha256(relative.encode("utf-8")).hexdigest()[:16] + ".txt"
        (output_dir / split / output_name).write_text(text + "\n", encoding="utf-8")
        stats[split]["documents"] += 1
        stats[split]["characters"] += len(text)
        stats[split]["languages"][manifest[relative]["language"]] += 1
        source_report.append({
            "path": relative,
            "source": manifest[relative]["source"],
            "license": manifest[relative]["license"],
            "language": manifest[relative]["language"],
            "sha256": content_hash,
            "split": split,
            "characters": len(text),
        })

    report = {
        "dataset": "ZERO AI",
        "seed": seed,
        "split_policy_percent": SPLIT_BUCKETS,
        "documents_total": len(source_report),
        "splits": {
            name: {
                "documents": value["documents"],
                "characters": value["characters"],
                "languages": dict(value["languages"]),
            } for name, value in stats.items()
        },
        "sources": source_report,
        "warning": "Document-level deterministic split; small corpora may not populate every split. Review rights and quality before training.",
    }
    (output_dir / "dataset-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--seed", default="zero-ai-v1")
    args = parser.parse_args()
    report = build_dataset(args.raw_dir, args.manifest, args.output_dir, args.seed)
    print(json.dumps({
        "documents_total": report["documents_total"],
        "splits": report["splits"],
        "report": str(args.output_dir / "dataset-report.json"),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
