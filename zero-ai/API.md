# ZERO AI native API

This FastAPI service loads only a locally trained ZERO AI checkpoint. It never calls a third-party model or inference provider.

## Run

```bash
python -m pip install -r zero-ai/requirements-serving.txt
cd zero-ai && uvicorn api.app:app --host 127.0.0.1 --port 8000
```

- `GET /health`: readiness, checkpoint and RAG-index status.
- `POST /api/chat`: native generation with optional lexical RAG context.
- The API returns HTTP 503 until a checkpoint exists and `ZERO_AI_MODEL_APPROVED=true` is set after evaluation.
- Set `ZERO_AI_CHECKPOINT`, `ZERO_AI_RAG_INDEX`, and `ZERO_AI_ALLOWED_ORIGINS` as needed.
- Keep the approval flag false for randomly initialized or merely smoke-trained checkpoints.

This is a base language model, not instruction-tuned. Training on a tiny corpus does not make it a capable assistant. Do not enable production inference until bilingual evaluation, safety checks, and quality review pass.
