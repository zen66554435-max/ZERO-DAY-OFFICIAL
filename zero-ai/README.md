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

Do not train directly from a repository crawl. Put reviewed UTF-8 text files in a local directory and create a JSONL manifest with one row per source. Example row:

```json
{"path":"ar/team-notes-01.txt","source":"ZERO DAY original team notes","license":"ZERO-DAY-OWNED","rights_confirmed":true,"model_training_allowed":true,"language":"ar"}
```

The two rights fields must be set only after the team verifies ownership or explicit model-training permission. The pipeline does not grant legal rights. It rejects likely secrets and common personal-data patterns, deduplicates content, and splits whole documents deterministically to prevent chunks from one document crossing splits.

```bash
python zero-ai/dataset/prepare_dataset.py --input-root ./approved-source --manifest ./approved-source/manifest.jsonl --output ./zero-ai/data/training/processed
python zero-ai/native/train.py --data-dir ./zero-ai/data/training/processed/train --output ./zero-ai/data/training/checkpoints/zero-ai-small.pt
python zero-ai/native/evaluate.py --checkpoint ./zero-ai/data/training/checkpoints/zero-ai-small.pt --data-dir ./zero-ai/data/training/processed/validation
```

Keep the test split untouched until final evaluation. Review `report.json` and each source's provenance before training. The pipeline requires at least three distinct approved documents and non-empty train/validation/test splits.

## Prepare an approved training dataset

Do not train directly from a repository crawl. Put reviewed UTF-8 text files in a local directory and create a JSONL manifest with one row per source. Example row:

```json
{"path":"ar/team-notes-01.txt","source":"ZERO DAY original team notes","license":"ZERO-DAY-OWNED","rights_confirmed":true,"model_training_allowed":true,"language":"ar"}
```

The two rights fields must be set only after the team verifies ownership or explicit model-training permission. The pipeline does not grant legal rights. It rejects likely secrets and common personal-data patterns, deduplicates content, and splits whole documents deterministically to prevent chunks from one document crossing splits.

```bash
python zero-ai/dataset/prepare_dataset.py --input-root ./approved-source --manifest ./approved-source/manifest.jsonl --output ./zero-ai/data/training/processed
python zero-ai/native/train.py --data-dir ./zero-ai/data/training/processed/train --output ./zero-ai/data/training/checkpoints/zero-ai-small.pt
python zero-ai/native/evaluate.py --checkpoint ./zero-ai/data/training/checkpoints/zero-ai-small.pt --data-dir ./zero-ai/data/training/processed/validation
```

Keep the test split untouched until final evaluation. Review report.json and each source's provenance before training. The pipeline requires at least three distinct approved documents and non-empty train/validation/test splits.
