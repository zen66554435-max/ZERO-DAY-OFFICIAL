# ZERO AI — Qwen Multimodal Architecture

## Product direction

ZERO AI is the ZERO DAY product and identity. Qwen is the open-weight model family used as the initial foundation. All inference is self-hosted by ZERO DAY; the browser never calls a model vendor API. The model registry in `config/qwen-models.toml` is the source of truth for model candidates and license gates.

## Model map

| Capability | Initial candidate | Role | Readiness |
|---|---|---|---|
| Main reasoning and generation | `Qwen/Qwen4-35B-A3B` | Arabic/English conversation, reasoning, coding, tool use | Candidate; GPU and quality validation required |
| Image/video understanding | Qwen4 vision encoder in the main model | Understand uploaded images and sampled video frames | Candidate; validate supported runtime and formats |
| Image generation/editing | `Qwen/Qwen-Image` | Text-to-image and image editing | Candidate; pin model revision and verify license |
| Speech recognition | `Qwen/Qwen3-ASR-1.7B` | Arabic/English/Turkish speech-to-text | Candidate; benchmark Syrian Arabic |
| Speech generation | `Qwen/Qwen3-TTS-12Hz-1.7B-Base` | Voice generation foundation | Candidate; official language list does not include Arabic |

The official Qwen4-35B-A3B model card describes a multimodal model with a vision encoder, 35B total language parameters with about 3B activated per token, plus large embedding components. It is not a small laptop model. Quantization reduces memory needs but does not make CPU-only production serving realistic.

## Important licensing decision

- Qwen4-35B-A3B is published under Apache-2.0.
- Qwen3-TTS is published under Apache-2.0, but the official supported language list does not include Arabic. Arabic fine-tuning is a separate research and data project, not a feature we can claim today.
- Qwen3-ASR supports Arabic, English and Turkish in the published language list.
- The Qwen-Image-2.1 repository uses a Qwen Research License that limits use to non-commercial purposes unless a separate commercial license is obtained. It is disabled in the registry. Use the Apache-2.0 Qwen-Image candidate for a commercial-capable path, subject to review of the exact model revision and dependencies.

A model being downloadable without charge does not automatically grant commercial rights or remove GPU hosting costs. Preserve each upstream license and attribution requirement.

## Runtime architecture

```text
ZERO AI Web / Mobile Client
        |
        v
ZERO AI FastAPI Gateway
        |
        +--> Conversation / Identity / Memory / RAG
        |
        +--> Qwen4 self-hosted inference server
        |       +--> text reasoning and coding
        |       +--> image/video understanding
        |
        +--> Qwen3-ASR worker
        |       +--> microphone audio -> Arabic/English/Turkish text
        |
        +--> Qwen3-TTS worker
        |       +--> text -> speech (Arabic remains gated pending fine-tuning)
        |
        +--> Qwen-Image worker
                +--> prompt/reference -> generated or edited image
```

The gateway talks only to private model-server addresses on the internal network. Do not expose vLLM/SGLang ports directly to browsers. Keep model weights outside Git and download them only in an authorized deployment step. Never embed secrets in frontend variables.

## Delivery sequence

1. **Registry and license gates** — completed in this branch when CI passes.
2. **Runtime compatibility spike** — pin exact Qwen revisions, verify Transformers/vLLM/SGLang support, quantization, GPU memory and throughput.
3. **Text + vision inference** — self-host Qwen4 behind the existing FastAPI gateway; keep readiness false until health and Arabic/English evaluation pass.
4. **Arabic speech input** — add ASR endpoint and streaming transport; benchmark Syrian dialect and mobile microphone quality.
5. **Speech output** — validate Qwen3-TTS supported languages, then build an Arabic fine-tuning dataset with speaker consent and documented rights. Do not clone anyone's voice without permission.
6. **Image generation/editing** — integrate the Apache-2.0 candidate in a separate worker and enforce upload size/type limits.
7. **Memory, RAG and tools** — reuse existing ZERO AI components; keep retrieved content separate from system instructions and require explicit authorization for consequential actions.
8. **Release gate** — bilingual quality, vision, speech, security, load, latency and cost evaluation; human sign-off before public inference.

## Current status

This branch introduces the model registry, policy validation and architecture documentation. It does not download weights, provision GPUs, run training, or claim that inference is live. The current native-from-scratch prototype remains in the repository as historical/experimental code and is not silently replaced.
