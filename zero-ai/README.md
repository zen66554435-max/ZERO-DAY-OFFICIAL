# ZERO AI — ZERO DAY

ZERO AI is being developed as a native bilingual language model by ZERO DAY. The active generation track is a decoder-only Transformer initialized with random weights and trained by the team from reviewed data. It does **not** use or wrap a third-party pretrained language model or external inference API.

## Current phase: native model foundation

Implemented in the current `main` line:
- a UTF-8 byte tokenizer for Arabic and English;
- a small causal Transformer architecture with randomly initialized weights;
- a local training loop that reads team-provided UTF-8 text files;
- a local generation script that loads only ZERO AI checkpoints;
- a training-data policy and bilingual tokenizer tests.

The existing repository knowledge ingestion and lexical retrieval remain available as a separate RAG support layer. RAG does not train the model and does not replace its language-model weights.

## Run the tests

From the repository root:

```bash
python -m unittest discover -s zero-ai/tests -v
python zero-ai/ingestion/build_corpus.py --root . --output zero-ai/data/processed/chunks.jsonl
```

## Train ZERO AI from scratch

Install PyTorch:

```bash
python -m pip install -r zero-ai/requirements-training.txt
```

Add reviewed, licensed UTF-8 `.txt` files under `zero-ai/data/training/raw/`, then run:

```bash
python zero-ai/native/train.py --data-dir zero-ai/data/training/raw --output zero-ai/data/training/checkpoints/zero-ai-small.pt --steps 2000
python zero-ai/native/generate.py --checkpoint zero-ai/data/training/checkpoints/zero-ai-small.pt --prompt "مرحباً، أنا ZERO AI"
```

## Honest capability status

This is an architecture and training-pipeline foundation, **not a capable pretrained assistant yet**. No production training corpus or trained checkpoint is included. A small random-initialized model trained on a tiny text collection will not behave like ChatGPT. Meaningful bilingual pretraining requires a large, legally usable, high-quality dataset, extensive compute, evaluation, and iterative training. The user's 8 GB RAM / GTX 1650 Ti laptop can be used for code checks and very small experiments, but is not sufficient for training a competitive general-purpose model from scratch.

## Data and security policy

- Never train on secrets, credentials, private conversations, or confidential data.
- Do not commit raw datasets, checkpoints, or model weights.
- Record dataset provenance, license, language balance, quality review, and deduplication.
- Repository files are not automatically approved training data.
- Keep user-facing claims aligned with measured evaluation results.

## Native API

The native FastAPI service is documented in [API.md](API.md). It loads only a locally trained ZERO AI checkpoint and optionally uses the separate lexical RAG index:

```bash
python -m pip install -r zero-ai/requirements-serving.txt
cd zero-ai
uvicorn api.app:app --host 127.0.0.1 --port 8000
```

- `GET /health` reports checkpoint and model readiness.
- `POST /api/chat` is disabled with HTTP 503 until a checkpoint is loaded and explicitly approved after evaluation.
- No third-party inference provider or external model is called.
- Use [native/evaluate.py](native/evaluate.py) on held-out validation/test data before considering approval.
- The published development page is available at `/zero-ai` on the ZERO DAY website.

## Prepare an approved training dataset

Use the canonical provenance validator in data/training/build_dataset.py. Do not train directly from a repository crawl. Put reviewed UTF-8 text files under a local raw directory and keep the JSONL manifest outside that directory.

Each manifest row requires path, source, license, rights_confirmed=true, model_training_allowed=true, and language (ar, en, or mixed). Set the two rights fields only after a human verifies ownership or explicit permission for model training. The pipeline rejects unmanifested files, secrets, likely email/phone personal data, invalid paths, duplicates, and documents with unconfirmed training rights.

Example row:

```json
{"path":"ar/team-notes-01.txt","source":"ZERO DAY original team notes","license":"ZERO-DAY-OWNED","rights_confirmed":true,"model_training_allowed":true,"language":"ar"}
```

```bash
python zero-ai/data/training/build_dataset.py --raw-dir ./approved-source/raw --manifest ./approved-source/manifest.jsonl --output-dir ./zero-ai/data/training/processed
python zero-ai/native/train.py --data-dir ./zero-ai/data/training/processed/train --output ./zero-ai/data/training/checkpoints/zero-ai-small.pt
python zero-ai/native/evaluate.py --checkpoint ./zero-ai/data/training/checkpoints/zero-ai-small.pt --data-dir ./zero-ai/data/training/processed/validation
```

The builder assigns whole documents to deterministic splits and requires at least three distinct approved documents so train, validation, and test are all non-empty. Review dataset-report.json and each source's provenance before training. Automated secret/PII screening is incomplete and does not grant legal rights. Keep the test split untouched until final evaluation.
