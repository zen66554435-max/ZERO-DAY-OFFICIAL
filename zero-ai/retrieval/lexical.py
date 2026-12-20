"""Small deterministic lexical retrieval baseline used before vector search."""
from __future__ import annotations

import re
from collections import Counter
from typing import Iterable

TOKEN_RE = re.compile(r"[\w\u0600-\u06ff]+", re.UNICODE)


def tokenize(text: str) -> list[str]:
    return [token.casefold() for token in TOKEN_RE.findall(text)]


def search(query: str, records: Iterable[dict], limit: int = 5) -> list[dict]:
    query_terms = set(tokenize(query))
    if not query_terms or limit <= 0:
        return []
    ranked = []
    for record in records:
        counts = Counter(tokenize(record.get("text", "")))
        score = sum(counts[term] for term in query_terms)
        if score:
            ranked.append((score, record))
    ranked.sort(key=lambda item: (-item[0], item[1].get("source", ""), item[1].get("chunk_index", 0)))
    return [{"score": score, **record} for score, record in ranked[:limit]]
