# ZERO AI training corpus intake

This directory contains instructions and an example manifest only. Do not commit raw training documents or generated datasets/checkpoints.

## Required intake format

1. Put UTF-8 plain-text documents in `raw/` (subfolders are allowed).
2. Create `manifest.jsonl` in this directory. Each line is a JSON object with:
   - `path`: relative path under `raw/`, e.g. `ar/intro.txt`
   - `source`: human-readable origin / publisher / author
   - `license`: exact license name or written permission reference
   - `rights_confirmed`: `true` only after ZERO DAY has verified ownership or permission
   - `model_training_allowed`: `true` only when the source terms explicitly permit model training
   - `language`: `ar`, `en`, or `mixed`
3. Run the dataset builder below. It rejects unmanifested files, unsafe paths, missing rights confirmation, missing training permission, likely secrets/personal data, binary files, duplicates, and undersized documents.
4. Review the generated report and inspect the source materials before training.

Example:

```json
{"path":"ar/zero-day-intro.txt","source":"ZERO DAY original documentation","license":"ZERO DAY owned content","rights_confirmed":true,"model_training_allowed":true,"language":"ar"}
```

Do not mark a document as approved merely because it is publicly accessible. Public access does not automatically grant model-training rights. Never include credentials, personal data, private conversations, confidential information, or copyrighted content without permission.

## Build a deterministic, document-level split

```bash
python zero-ai/data/training/build_dataset.py --raw-dir zero-ai/data/training/raw --manifest zero-ai/data/training/manifest.jsonl --output-dir zero-ai/data/training/processed
```

The builder writes separate `train/`, `validation/`, and `test/` text files, plus a JSON report containing counts and hashes but not document contents. At least three distinct documents are required. The builder assigns whole documents deterministically and guarantees non-empty train/validation/test splits; with very small corpora, evaluation metrics are not statistically meaningful.

Train only on the train split:

```bash
python zero-ai/native/train.py --data-dir zero-ai/data/training/processed/train --output zero-ai/data/training/checkpoints/zero-ai-small.pt
```

The first prototype is intentionally small. The generated split is only as trustworthy as the provenance, rights review, quality, language balance, and scale of the supplied corpus.
