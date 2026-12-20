# ZERO AI Native Model (from-scratch track)

This track is the only intended generation path for ZERO AI. It defines a small decoder-only Transformer whose parameters are initialized randomly and trained from text files supplied by the team. It does not download, call, wrap, or load weights from Qwen, Llama, Gemma, GPT, Gemini, or another pretrained language model.

## Important status

This is an engineering foundation, **not a trained conversational model**. A randomly initialized model will produce poor or meaningless text until trained on a sufficiently large, licensed, reviewed corpus. The included byte tokenizer and model architecture are implementation components, not evidence of model capability.

## Modern bilingual training path

The quality-track adds a modern decoder-only architecture in `modern_model.py`: RMSNorm, RoPE, grouped-query attention, SwiGLU, and PyTorch scaled-dot-product attention. `train_tokenizer.py` trains a SentencePiece BPE tokenizer from the approved train split; `train_modern.py` trains only from random initialization with BF16/FP16 autocast, gradient accumulation, gradient clipping, periodic checkpoints, and resume support.

Example (run only after the data rights gate has approved the corpus and the deterministic split builder has produced `processed/train/`):

```bash
python zero-ai/native/train_tokenizer.py --data-dir zero-ai/data/training/processed/train --model-prefix zero-ai/data/training/tokenizer/zero-ai-bilingual --vocab-size 32000
python zero-ai/native/train_modern.py --data-dir zero-ai/data/training/processed/train --tokenizer zero-ai/data/training/tokenizer/zero-ai-bilingual.model --output zero-ai/data/training/checkpoints/zero-ai-modern.pt --steps 1000
```

The modern checkpoint format is a research artifact and is deliberately marked `approved_for_inference: false`. The current production API still loads the legacy prototype checkpoint format; do not point it at a modern checkpoint or enable inference until a reviewed adapter, held-out bilingual evaluation, safety suite, and human approval are implemented.

## Design

- UTF-8 byte-level tokenizer: fixed vocabulary of 258 tokens; handles Arabic and English without external tokenizer assets.
- Decoder-only causal Transformer: learned token and position embeddings, masked self-attention, feed-forward blocks, final normalization and language-model head.
- Training from random initialization only: no pretrained checkpoint loading path.
- Training data is supplied locally as UTF-8 .txt files. No corpus or model weights are committed.
- Checkpoints are local artifacts and must not be committed.
- CPU is supported for tiny experiments. CUDA is used when available.

## Install

Python 3.10+ and PyTorch are required:

```bash
python -m pip install -r zero-ai/requirements-training.txt
```

## Prepare data

Place reviewed, licensed UTF-8 text files under `zero-ai/data/training/raw/`. Do not include secrets, personal data, private conversations, scraped copyrighted books, or material without training rights.

## Train a tiny experimental model

```bash
python zero-ai/native/train.py --data-dir zero-ai/data/training/raw --output zero-ai/data/training/checkpoints/zero-ai-small.pt --steps 2000
```

The default configuration is intentionally small for architecture validation, not production quality. Training from scratch on a small corpus is not enough to create a capable assistant. Meaningful pretraining requires a much larger curated dataset and substantially more compute.

## Generate

```bash
python zero-ai/native/generate.py --checkpoint zero-ai/data/training/checkpoints/zero-ai-small.pt --prompt "مرحباً، أنا ZERO AI"
```

## No external model dependency

The native training and generation scripts do not use Ollama, external inference APIs, model hubs, pretrained embeddings, or pretrained model weights. The separate RAG retrieval layer may be used to provide factual context, but it does not replace model training or change model weights.
