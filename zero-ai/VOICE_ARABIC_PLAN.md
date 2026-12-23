# ZERO AI — Arabic Voice Plan

## Target experience

A user can speak naturally in Arabic, receive a transcript, send it to the ZERO AI brain, and hear a spoken answer. The first release can use streaming speech recognition followed by text generation and speech synthesis; true full-duplex interruption is a later milestone.

## Qwen components

- **ASR:** `Qwen/Qwen3-ASR-1.7B` (or 0.6B after latency comparison). The official model family lists Arabic, English and Turkish. Evaluate Modern Standard Arabic and Syrian colloquial speech separately.
- **TTS:** `Qwen/Qwen3-TTS-12Hz-1.7B-Base`. The official Qwen3-TTS language list includes ten languages but not Arabic. Treat it as a foundation for experimentation, not an Arabic-ready synthesizer.
- **Arabic adaptation:** fine-tune only after obtaining a speaker-consented Arabic dataset with explicit training rights, dialect labels, clean transcripts, sampling metadata and train/validation/test separation. Evaluate intelligibility, pronunciation, naturalness, speaker similarity and accent stability with native listeners.

## API contract proposal

- `POST /api/voice/transcribe` — accepts a bounded audio upload; returns transcript, detected language and timing metadata.
- `POST /api/voice/speak` — accepts text and a configured voice profile; returns audio or a stream.
- `POST /api/voice/session` — creates an authenticated short-lived session for streaming ASR, brain responses and TTS chunks.
- The browser accesses only the ZERO AI gateway. ASR/TTS workers stay on the private network.

## Voice identity

Create an original ZERO AI voice profile. Do not imitate a real person's voice without their explicit permission. Store only voice samples that the speaker has knowingly supplied for this purpose, with a clear deletion path and retention policy.

## Release criteria

1. Arabic transcript accuracy measured on held-out recordings, including Syrian colloquial speech and noisy phone microphones.
2. Human-rated Arabic pronunciation, prosody, intelligibility and naturalness.
3. No unsupported claim that official Qwen3-TTS natively supports Arabic.
4. Latency measurements for first transcript, first response token and first audio chunk.
5. Explicit consent and data provenance for every voice-training recording.
