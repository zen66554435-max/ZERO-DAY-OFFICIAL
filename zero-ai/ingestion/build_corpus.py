#!/usr/bin/env python3
"""Build a safe, deterministic JSONL corpus from text files in a repository."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Iterable

EXTENSIONS = {
    ".md", ".mdx", ".txt", ".rst", ".py", ".ts", ".tsx", ".js", ".jsx",
    ".json", ".yaml", ".yml", ".toml", ".sql", ".html", ".css",
}
SKIP_DIRS = {
    ".git", "node_modules", "dist", "build", "coverage", ".next", ".venv",
    "venv", "__pycache__", "data", "models", "vendor",
}
SKIP_NAMES = {".env", ".env.local", "id_rsa", "id_ed25519"}
SECRET_PATTERNS = [
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"(?i)(?:api[_-]?key|secret|access[_-]?token)\s*[:=]\s*['\"][^'\"]{12,}"),
]
DEFAULT_CHUNK_CHARS = 1800
DEFAULT_OVERLAP_CHARS = 220
MAX_FILE_BYTES = 1_000_000


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def language_hint(text: str) -> str:
    arabic = len(re.findall(r"[\u0600-\u06ff]", text))
    latin = len(re.findall(r"[A-Za-z]", text))
    if arabic and latin:
        return "ar-en"
    if arabic:
        return "ar"
    if latin:
        return "en"
    return "unknown"


def is_secret_or_binary(path: Path, raw: bytes) -> bool:
    if path.name.lower() in SKIP_NAMES or b"\x00" in raw:
        return True
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return True
    return any(pattern.search(text) for pattern in SECRET_PATTERNS)


def iter_source_files(root: Path) -> Iterable[Path]:
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in EXTENSIONS:
            continue
        relative = path.relative_to(root)
        if any(part in SKIP_DIRS for part in relative.parts):
            continue
        if path.name.lower() in SKIP_NAMES:
            continue
        try:
            if path.stat().st_size > MAX_FILE_BYTES:
                continue
        except OSError:
            continue
        yield path


def split_text(text: str, chunk_chars: int = DEFAULT_CHUNK_CHARS,
               overlap_chars: int = DEFAULT_OVERLAP_CHARS) -> list[str]:
    if chunk_chars < 100:
        raise ValueError("chunk_chars must be at least 100")
    if overlap_chars < 0 or overlap_chars >= chunk_chars:
        raise ValueError("overlap_chars must be >= 0 and smaller than chunk_chars")

    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = "\n".join(line.rstrip() for line in normalized.split("\n")).strip()
    if not normalized:
        return []

    # Prefer paragraph boundaries, then hard-split oversized paragraphs.
    paragraphs = re.split(r"\n\s*\n", normalized)
    units: list[str] = []
    for paragraph in paragraphs:
        paragraph = paragraph.strip()
        if not paragraph:
            continue
        while len(paragraph) > chunk_chars:
            cut = paragraph.rfind(" ", 0, chunk_chars + 1)
            if cut < chunk_chars // 2:
                cut = chunk_chars
            units.append(paragraph[:cut].strip())
            paragraph = paragraph[max(cut - overlap_chars, 0):].strip()
        units.append(paragraph)

    chunks: list[str] = []
    current = ""
    for unit in units:
        candidate = f"{current}\n\n{unit}".strip() if current else unit
        if len(candidate) <= chunk_chars:
            current = candidate
        else:
            if current:
                chunks.append(current)
            if chunks and overlap_chars:
                prefix = chunks[-1][-overlap_chars:]
                current = f"{prefix}\n\n{unit}".strip()
                if len(current) > chunk_chars:
                    current = unit
            else:
                current = unit
    if current:
        chunks.append(current)
    return [chunk for chunk in chunks if chunk]


def build_records(root: Path, chunk_chars: int, overlap_chars: int) -> list[dict]:
    records: list[dict] = []
    for path in iter_source_files(root):
        try:
            raw = path.read_bytes()
            if is_secret_or_binary(path, raw):
                continue
            text = raw.decode("utf-8-sig")
        except (OSError, UnicodeDecodeError):
            continue
        relative = path.relative_to(root).as_posix()
        for index, chunk in enumerate(split_text(text, chunk_chars, overlap_chars)):
            digest = sha256(chunk)
            records.append({
                "id": sha256(f"{relative}:{index}:{digest}"),
                "source": relative,
                "chunk_index": index,
                "language": language_hint(chunk),
                "content_sha256": digest,
                "text": chunk,
            })
    return records


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--output", type=Path, default=Path("zero-ai/data/processed/chunks.jsonl"))
    parser.add_argument("--chunk-chars", type=int, default=DEFAULT_CHUNK_CHARS)
    parser.add_argument("--overlap-chars", type=int, default=DEFAULT_OVERLAP_CHARS)
    args = parser.parse_args()

    root = args.root.resolve()
    output = args.output.resolve()
    records = build_records(root, args.chunk_chars, args.overlap_chars)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", encoding="utf-8") as handle:
        for record in records:
            handle.write(json.dumps(record, ensure_ascii=False) + "\n")
    print(f"Wrote {len(records)} chunks to {output}")


if __name__ == "__main__":
    main()
