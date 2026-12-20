# ZERO AI dataset preparation

The preparation script accepts only an explicit JSONL manifest. It does not scrape the web, crawl GitHub, or automatically approve repository files.

Each row requires:

- path: relative path under the input root; traversal and absolute paths are rejected.
- source: human-readable provenance.
- license: the actual license or ownership basis.
- rights_confirmed: set to true only after a human verifies the rights.
- model_training_allowed: explicit confirmation that training is permitted.
- language: ar or en.

Example:

```json
{"path":"ar/owned-notes.txt","source":"ZERO DAY authored notes","license":"ZERO-DAY-OWNED","rights_confirmed":true,"model_training_allowed":true,"language":"ar"}
```

The tool screens for common credential patterns and likely email/phone personal data, normalizes UTF-8 text, deduplicates documents/chunks, and assigns whole documents to deterministic train/validation/test splits. Automated screening is not a guarantee that all personal or confidential data has been removed. A human must review the sources and output report.

Example:

```bash
python zero-ai/dataset/prepare_dataset.py --input-root ./approved-source --manifest ./approved-source/manifest.jsonl --output ./zero-ai/data/training/processed
```

At least three distinct documents are required so all three splits can be non-empty. The script writes JSONL per split and TXT language files compatible with the native trainer/evaluator. Never commit private source files, the manifest if it contains sensitive provenance, or generated checkpoints unless reviewed and explicitly intended for publication.
