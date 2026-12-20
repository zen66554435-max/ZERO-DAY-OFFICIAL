# Run ZERO AI locally (no paid API)

ZERO AI currently uses a transparent RAG architecture: repository knowledge is indexed separately, then a locally running language model writes the answer. This is not training a model from scratch.

## 1. Build the corpus and semantic index

From the repository root, use Python 3.10+:

```bash
python -m pip install -r zero-ai/requirements-rag.txt
python zero-ai/ingestion/build_corpus.py --root . --output zero-ai/data/processed/chunks.jsonl
python zero-ai/retrieval/build_vector_index.py --input zero-ai/data/processed/chunks.jsonl
```

The embedding model `intfloat/multilingual-e5-small` is downloaded on first use. Keep generated data and indexes local; review licenses and exclude private material.

## 2. Install and start local generation

Install Ollama from its official distribution, start the local service, then download a small model:

```bash
ollama pull qwen2.5:1.5b
```

The default adapter calls only `http://127.0.0.1:11434`; it does not send prompts to a paid cloud API. You can choose another locally installed Ollama model with `--model` or `ZERO_AI_MODEL`.

## 3. Ask a question

```bash
python zero-ai/generation/answer.py "اشرح بنية المشروع"
python zero-ai/generation/answer.py "Explain the project structure" --model qwen2.5:1.5b
```

The JSON response includes the generated answer, retrieved source paths, and model identifier. The model is instructed to abstain when retrieved context is insufficient and to cite source paths.

## Resource expectations

Embedding and generation are separate workloads. CPU mode is supported, but first-time model downloads require internet and disk space. A 1.5B generation model may still be slow on machines with limited RAM/VRAM; use a smaller quantized Ollama build if available, close other heavy applications, and treat actual speed as hardware-dependent. Free local execution has no API bill, but it is not unlimited hosted availability.

## Current limitations

- CLI only; no public HTTP endpoint or web chat UI is included yet.
- The local Ollama model must be installed and running by the operator.
- Retrieval quality and answer quality still need evaluation against a reviewed, representative ZERO DAY knowledge corpus.
- No training or fine-tuning is performed.
