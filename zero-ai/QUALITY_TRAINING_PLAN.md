# ZERO AI — Quality-First Native Training Plan

## Non-negotiable product constraints

- ZERO AI is a model trained from random initialization with ZERO DAY-owned weights.
- No hosted model, pretrained checkpoint, external inference API, or model fallback is permitted.
- Arabic and English are first-class languages. Evaluation must report each language separately.
- Retrieval-augmented generation (RAG) is a separate knowledge layer; it must not be presented as a substitute for language-model capability.
- Never mark a checkpoint production-approved merely because training completed.

## Current baseline and quality gap

The existing native prototype uses a UTF-8 byte tokenizer (258 symbols), a small decoder-only Transformer, and a basic next-token training loop. This is useful for validating the training path, but it is not a high-quality assistant foundation. Byte-level tokenization is inefficient for Arabic and English, and the current training loop lacks production-grade data packing, robust resume, distributed training, and instruction-following evaluation.

## Target architecture

Adopt a modern decoder-only Transformer trained from scratch:

- Train a dedicated bilingual subword tokenizer (SentencePiece BPE or equivalent), with explicit Arabic normalization policy and tests for Arabic diacritics, Alef variants, Persian/Arabic Yeh, punctuation, code, and mixed RTL/LTR text.
- Use pre-normalization RMSNorm, RoPE positional embeddings, SwiGLU MLPs, causal attention, and grouped-query attention where appropriate.
- Support BF16 mixed precision, gradient accumulation, activation checkpointing, efficient attention kernels, deterministic data ordering, periodic checkpoints, resume, and loss-scaler/gradient diagnostics.
- Keep model configuration, tokenizer files, dataset manifests, training code, and evaluation artifacts versioned independently from large weights.
- Build a reproducible training container and GPU training workflow. Do not use the Render web service or GitHub-hosted CPU runners for large-scale pretraining.

## Training stages

### Stage 0 — Data rights and quality gate

No large training run starts until a reviewed corpus is available. Every source must have provenance, exact license or written permission, explicit permission for model training, language metadata, deduplication, and PII/secrets screening. Public availability alone is not permission. Keep a held-out test set isolated from training and tuning.

### Stage 1 — Engineering pilot

Use a small, explicitly approved corpus to verify tokenizer coverage, loss reduction, checkpoint save/resume, deterministic splits, and evaluation. This stage proves the pipeline only; it does not qualify as an assistant model and must remain unavailable to users.

### Stage 2 — Bilingual base-model pretraining

Train a scale-appropriate model on a large, high-quality Arabic/English corpus using multi-GPU infrastructure. Set model size, token budget, and compute budget only after measuring corpus size, language balance, deduplication, and a short throughput benchmark. Avoid promising capability based on parameter count alone.

### Stage 3 — Assistant post-training

Create a separately governed, human-reviewed instruction dataset in Arabic and English. Apply supervised fine-tuning to ZERO AI's own base checkpoint, then preference/safety tuning only when the data and evaluation methodology are ready. No external teacher model or generated distillation output may be introduced unless separately authorized; the default is ZERO DAY-authored or properly licensed human-curated data.

### Stage 4 — Release gates

A candidate checkpoint must pass:
- Arabic and English held-out perplexity/loss reporting, with language-specific breakdowns.
- Instruction-following and multi-turn conversation suites in both languages.
- Factuality, abstention, refusal, prompt-injection, and harmful-request safety suites.
- Regression tests, reproducibility checks, tokenizer round-trip tests, and human review.
- Load, latency, memory, and failure testing on the actual serving hardware.

Only a signed-off candidate can be marked approved. Health checks alone do not establish chat readiness.

## Data intake requirements

The existing `zero-ai/data/training/README.md` manifest format remains the source-of-truth gate. Expand it with source URL or internal asset identifier, acquisition date, license evidence, rights reviewer, language, domain, and dataset version. Keep raw corpora and checkpoints out of Git; store approved artifacts in controlled object storage with checksums and access controls.

Minimum required dataset domains should include general Arabic, general English, bilingual technical material, software engineering, cybersecurity education, mathematics/reasoning, and instruction/dialogue examples. Domain balance and quality matter more than collecting arbitrary volume. Do not scrape websites or include copyrighted books, private chats, or personal data without documented permission.

## Compute and realistic expectations

A genuinely capable model trained from scratch requires substantial clean text and sustained GPU compute. The user's previously described 8 GB RAM / GTX 1650 Ti machine and the existing free CPU web service are suitable for code validation and tiny experiments, not high-quality large-scale pretraining. Provision a dedicated multi-GPU training environment before committing to a large run. Estimate cost and throughput from a benchmark before launching it.

## Immediate next actions

1. Review and approve a lawful bilingual corpus plan and the sources.
2. Build the tokenizer and modern training stack behind tests, without changing the production inference approval flag.
3. Run a small pipeline-validation experiment on approved data.
4. Benchmark the intended GPU environment and calculate the full training budget.
5. Launch pretraining only when data, compute, and evaluation gates are satisfied.

**Current status:** planning specification only. No high-quality weights, approved checkpoint, or production-ready assistant are claimed by this document.
