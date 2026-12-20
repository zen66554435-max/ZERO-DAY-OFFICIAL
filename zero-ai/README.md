# ZERO AI — ZERO DAY

ZERO AI is the team's independent AI application layer: an openly attributed base language model plus a bilingual (Arabic/English) retrieval-augmented knowledge system. The project does **not** claim that the base model was trained from scratch.

## Current phase: bilingual RAG foundation

This first foundation release:
- scans text-like files in the repository without modifying source files;
- skips secrets, binaries, generated folders, Git metadata, and its own output;
- normalizes text conservatively and splits it into bounded, overlap-aware chunks;
- writes JSONL chunks with source paths, stable IDs, language hints, and content hashes;
- includes deterministic tests and a lexical retrieval baseline.
- optionally builds a local semantic index with intfloat/multilingual-e5-small and FAISS (CPU);
- answers questions using retrieved context and a locally hosted Ollama model, with source-path citations and abstention when context is insufficient.
- includes a bilingual evaluation fixture and a Recall@K evaluator.

Semantic indexing downloads an open-weight embedding model on first use; no paid API is required.

## Requirements

- Python 3.10+
- Standard library only

## Build the local knowledge corpus

From the repository root:

```bash
python -m unittest discover -s zero-ai/tests -v
python zero-ai/ingestion/build_corpus.py --root . --output zero-ai/data/processed/chunks.jsonl
```

The corpus is generated locally and is intentionally not committed. Review source licensing and remove private or sensitive material before indexing or publishing any corpus.

## Run the local question-answer CLI

See [LOCAL-RUN.md](LOCAL-RUN.md) for installation and commands. Generation runs against a local Ollama service by default; no paid inference API is configured.

## Design

1. **Ingestion:** allowlisted text formats, conservative cleanup, deterministic chunk IDs.
2. **Retrieval:** lexical baseline plus optional multilingual E5 embeddings and FAISS inner-product search.
3. **Generation:** local Ollama adapter (default: qwen2.5:1.5b) receives retrieved passages only, follows Arabic/English language matching, cites source paths, and is instructed to abstain when evidence is missing. The base model and its license must be disclosed by the operator.
4. **Evaluation:** fixed Arabic/English questions, expected source paths, retrieval recall, and answer-grounding checks.

## Safety and data policy

- Never ingest `.env`, credentials, private keys, tokens, database dumps, or user-private data.
- Do not commit generated corpora, indexes, model weights, or secrets.
- Repository text is not automatically training data. Respect copyright, licenses, attribution, and data permissions.
- RAG provides access to retrieved knowledge; it does not retrain or change model weights.
