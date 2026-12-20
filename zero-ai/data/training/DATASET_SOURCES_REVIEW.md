# ZERO AI bilingual dataset source review (2026-12-20)

This is a source-discovery record, not a legal opinion or proof that source files have been downloaded, inspected, or approved. The license labels below are reported by the dataset publishers/cards and must be checked against the exact revision and any upstream terms before use.

## Candidate sources

### 1. ArabicText-Large
- Repository: https://huggingface.co/datasets/Jr23xd23/ArabicText-Large
- Reported license: Apache-2.0.
- Reported scale: 743,288 articles and 244,153,780 words; primarily Modern Standard Arabic.
- Potential role: Arabic general-domain pretraining.
- Risks / required checks: The card says the source is "Curated Sources" and provides broad category/quality summaries, but the upstream article-level rights and source URLs must be audited. The dataset card reports a quality average of 58.3%, so apply a stricter quality threshold and sample-review it. Check the exact dataset files, license file, and revision before ingestion.
- Decision: candidate only; not yet approved or downloaded.

### 2. UN-Arabic-English-Filtered
- Repository: https://huggingface.co/datasets/ymoslem/UN-Arabic-English-Filtered
- Reported license: CC-BY-4.0.
- Reported scale: about 19.3 million paired rows, with Arabic and English text fields.
- Potential role: bilingual alignment, translation, and language coverage. Preserve the official train/dev/test splits; never merge test rows into training.
- Risks / required checks: Samples include names, locations, and historical records. Run PII/sensitive-data screening, quality filtering, language checks, deduplication, and inspect source terms. Keep attribution and license notices. Do not use the test split for training.
- Decision: candidate only; not yet approved or downloaded.

### 3. KALIMAT — Arabic multipurpose corpus
- Repository: https://huggingface.co/datasets/drelhaj/KALIMAT
- Reported license: CC-BY-4.0.
- Reported scale: 18,256 Arabic news articles.
- Potential role: Arabic news/register coverage and domain diversity.
- Risks / required checks: News articles may contain third-party content, names, and personal information. Verify upstream rights and dataset license at the exact revision; perform PII screening and deduplication. Keep attribution.
- Decision: candidate only; not yet approved or downloaded.

### 4. Egyptian Arabic-English Parallel Corpus
- Repository: https://huggingface.co/datasets/Mo-Abdalkader/Egyptian-Arabic-English-Parallel-Corpus
- Reported license: CC-BY-4.0.
- Reported scale: publisher reports over 400,000 samples and more than one million sentences.
- Potential role: dialect coverage and bilingual instruction/translation examples, not general pretraining by itself.
- Risks / required checks: Verify the license file, dataset provenance, and exact train/test file separation. Review dialect quality and possible synthetic or repetitive samples. Keep attribution.
- Decision: candidate only; not yet approved or downloaded.

## Excluded from the default commercial-capable corpus

The following useful Arabic resources currently report NonCommercial terms and must not be mixed into a commercial ZERO AI training corpus without separate permission or a commercial license:
- KAUST FineWeb-Edu-Ar — reported CC-BY-NC-4.0.
- The Arabic Pile subsets — reported CC-BY-NC-4.0.
- Hala-4.6M-SFT — reported CC-BY-NC-4.0.
- Alexandria dialect corpus — reported CC-BY-NC-4.0 (some revisions also indicate NC-ND).

They may be reconsidered only if ZERO DAY explicitly chooses a strictly non-commercial research release or obtains separate written commercial permission. A public download link is not a license grant beyond the stated terms.

## English coverage gap

The current candidate list is Arabic-heavy plus bilingual UN/translation material. It is not yet sufficient for balanced English general-domain pretraining. Add a substantial English source only after confirming its corpus-level and upstream rights. Public-domain corpora and publisher-authorized English educational material are preferred. Harvard Library's Public Domain Corpus is a promising large-scale source, but access is by request; do not assume access or ingest it until the request and usage terms are approved.

## Ingestion policy

1. Pin each dataset to an immutable revision/commit and save the original dataset card, license text, and checksums.
2. Keep each source in a separate intake folder and source manifest entry; never flatten provenance away.
3. Preserve upstream train/dev/test splits. Deduplicate across sources without leaking evaluation material into training.
4. Filter PII, secrets, malware payloads, spam, boilerplate, low-quality machine text, and unsafe instructions. Keep a review log for rejected material.
5. Track Arabic MSA, dialect, English, and code-switching proportions separately.
6. Keep attribution notices and license records with derived datasets and model release artifacts.
7. Do not treat a dataset card's license badge as a substitute for reviewing upstream rights or applicable terms.

## Current state

- Four original ZERO AI educational seed drafts have been authored in `drafts/`.
- Those drafts remain excluded from training until the owner-review manifest is approved.
- No third-party dataset has been downloaded or ingested by this change.
- No weights have been trained and no production approval flag has been enabled.
