# ZERO AI original bilingual seed drafts

This folder contains four original educational draft documents authored for the ZERO AI project at the user's request:

- `ar-foundations.txt` — Arabic software engineering and reliability.
- `ar-cybersecurity.txt` — Arabic defensive cybersecurity.
- `en-engineering.txt` — English software engineering and reliability.
- `en-security.txt` — English defensive cybersecurity.
- `manifest.draft.jsonl` — provenance and rights-review status for these drafts.

## Important status

These are **seed drafts for human review**, not a production training corpus. They are intentionally excluded from the approved `raw/` intake path. The manifest marks both `rights_confirmed` and `model_training_allowed` as false. Do not change those flags until the ZERO DAY project owner has reviewed the material and explicitly confirmed that the project may use it for model training.

The current four documents are far too small to train a capable language model. They are useful as a style/domain seed and as a starting point for building a much larger, reviewed dataset. High-quality pretraining requires substantial diverse text, careful deduplication, balanced Arabic/English coverage, and a held-out evaluation set. Assistant behavior also requires a separately curated instruction dataset and post-training stage.

## Expansion requirements

Expand each topic into many independent documents and examples rather than repeating templates. Include:
- explanatory articles at beginner, intermediate, and advanced levels;
- worked examples, counterexamples, and step-by-step debugging reasoning;
- question/answer pairs with evidence-based answers and explicit uncertainty;
- bilingual technical glossaries with consistent terminology;
- software engineering, mathematics, general knowledge, and safe defensive security;
- instruction-following and multi-turn dialogue examples written and reviewed by humans.

Every item must have provenance, language, topic, quality review, and training-rights status. Keep personal data, credentials, private conversations, and unlicensed copyrighted material out of the corpus.

## Next gate

After owner review, move only approved source files into `raw/`, create the approved `manifest.jsonl`, run the dataset validator, inspect the split report, and keep validation/test documents isolated. Do not start training from this draft folder and do not enable production inference.
