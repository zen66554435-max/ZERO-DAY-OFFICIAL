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
- Set `ZERO_AI_CHECKPOINT`, `ZERO_AI_RAG_INDEX`, and `ZERO_AI_ALLOWED_ORIGINS` as needed. For a modern SentencePiece checkpoint, also set `ZERO_AI_TOKENIZER` to the matching `.model` file; the serving image includes SentencePiece support.
- Keep the approval flag false for randomly initialized or merely smoke-trained checkpoints.

The API supports the legacy byte-tokenizer prototype and the modern native checkpoint format (RMSNorm/RoPE/GQA/SwiGLU). The modern checkpoint must be paired with the exact tokenizer used during training. This is a base language model, not instruction-tuned. Training on a tiny corpus does not make it a capable assistant. Do not enable production inference until bilingual evaluation, safety checks, and quality review pass.

## Held-out language-model evaluation

After training, evaluate only on a separately generated `validation/` or `test/` split:

```bash
python zero-ai/native/evaluate.py --checkpoint zero-ai/data/training/checkpoints/zero-ai-small.pt --data-dir zero-ai/data/training/processed/validation
```

The report includes mean cross-entropy and perplexity. These are training diagnostics, not proof that the base model follows instructions or provides useful assistant responses. Keep production inference disabled until Arabic and English evaluations and qualitative safety reviews pass.
