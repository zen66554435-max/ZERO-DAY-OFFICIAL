# Run the native ZERO AI model locally

The native track trains ZERO AI's own small decoder-only Transformer from random initialization. It does not call Ollama, external inference APIs, model hubs, or pretrained model weights.

## 1. Install training dependency

```bash
python -m pip install -r zero-ai/requirements-training.txt
```

## 2. Prepare training data

Place reviewed, licensed UTF-8 text files under `zero-ai/data/training/raw/`. Do not use private conversations, personal data, secrets, confidential content, or copyrighted material without training permission. The repository intentionally ships without a training corpus.

## 3. Train from scratch

```bash
python zero-ai/native/train.py --data-dir zero-ai/data/training/raw --output zero-ai/data/training/checkpoints/zero-ai-small.pt --steps 2000
```

The default model is deliberately tiny for pipeline validation. Increase size only after measuring available memory and training stability.

## 4. Generate text

```bash
python zero-ai/native/generate.py --checkpoint zero-ai/data/training/checkpoints/zero-ai-small.pt --prompt "مرحباً، أنا ZERO AI"
```

## Resource and quality expectations

Training uses CUDA when PyTorch detects a compatible GPU; otherwise it uses CPU. An 8 GB RAM laptop with a 4 GB GTX 1650 Ti is suitable only for small experiments and code validation. It cannot train a competitive general-purpose bilingual language model from scratch. Meaningful results require a large, licensed corpus and substantially more compute.

A checkpoint produced from a tiny corpus is an experiment, not a finished assistant. Evaluate loss, held-out perplexity, Arabic/English quality, factuality, safety, and memorization before describing a model as usable.

## Retrieval

The existing ingestion and lexical retrieval code can supply source passages as RAG context. This retrieval layer is separate from the native language model and does not use a third-party embedding model in this native track.
