import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data" / "training"))
from build_dataset import build_dataset, load_manifest


class DatasetBuilderTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.raw = self.root / "raw"
        self.raw.mkdir()
        self.manifest = self.root / "manifest.jsonl"
        self.output = self.root / "processed"

    def tearDown(self):
        self.temp.cleanup()

    def write_document(self, relative, content):
        path = self.raw / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    def write_manifest(self, entries):
        self.manifest.write_text(
            "\n".join(json.dumps(entry, ensure_ascii=False) for entry in entries),
            encoding="utf-8",
        )

    def entry(self, relative):
        return {
            "path": relative, "source": "ZERO DAY original material",
            "license": "ZERO DAY owned content", "rights_confirmed": True,
            "model_training_allowed": True, "language": "ar" if relative.startswith("ar/") else "en",
        }

    def test_builds_document_level_splits_and_report(self):
        docs = ["This is an English training document. " * 8,
                "هذا نص عربي تجريبي لتدريب زيرو داي. " * 8,
                "Another owned English text for model training. " * 8]
        paths = ["en/a.txt", "ar/b.txt", "en/c.txt"]
        entries = []
        for path, content in zip(paths, docs):
            self.write_document(path, content)
            entries.append(self.entry(path))
        self.write_manifest(entries)
        report = build_dataset(self.raw, self.manifest, self.output, seed="test")
        self.assertEqual(report["documents_total"], 3)
        written = sum(len(list((self.output / split).glob("*.txt")))
                      for split in ("train", "validation", "test"))
        self.assertEqual(written, 3)
        self.assertTrue((self.output / "dataset-report.json").is_file())

    def test_rejects_unmanifested_files(self):
        self.write_document("unlisted.txt", "A sufficiently long document. " * 8)
        self.write_manifest([])
        with self.assertRaisesRegex(ValueError, "Unmanifested"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_rejects_unconfirmed_rights(self):
        self.write_document("en/a.txt", "A sufficiently long document. " * 8)
        item = self.entry("en/a.txt")
        item["rights_confirmed"] = False
        self.write_manifest([item])
        with self.assertRaisesRegex(ValueError, "rights are not confirmed"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_rejects_duplicate_documents(self):
        content = "This owned training content is long enough. " * 8
        self.write_document("en/a.txt", content)
        self.write_document("en/b.txt", content)
        self.write_manifest([self.entry("en/a.txt"), self.entry("en/b.txt")])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_rejects_secret_like_content(self):
        self.write_document("en/a.txt", ("Ordinary safe documentation. " * 5) +
                            "api_key='this-is-a-secret-token-value'")
        self.write_manifest([self.entry("en/a.txt")])
        with self.assertRaisesRegex(ValueError, "Potential secret"):
            build_dataset(self.raw, self.manifest, self.output)


    def test_rejects_unapproved_model_training_rights(self):
        self.write_document("en/a.txt", "A sufficiently long document. " * 8)
        item = self.entry("en/a.txt")
        item["model_training_allowed"] = False
        self.write_manifest([item])
        with self.assertRaisesRegex(ValueError, "Model training is not allowed"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_rejects_likely_personal_data(self):
        self.write_document("en/a.txt", ("Ordinary training text with no personal details. " * 5) +
                            "Contact user@example.com for details.")
        self.write_manifest([self.entry("en/a.txt")])
        with self.assertRaisesRegex(ValueError, "Potential personal data"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_requires_non_empty_three_way_split(self):
        self.write_document("en/a.txt", "First approved training document. " * 8)
        self.write_document("en/b.txt", "Second approved training document. " * 8)
        self.write_manifest([self.entry("en/a.txt"), self.entry("en/b.txt")])
        with self.assertRaisesRegex(ValueError, "At least 3 distinct"):
            build_dataset(self.raw, self.manifest, self.output)

    def test_manifest_rejects_parent_traversal(self):
        item = self.entry("../outside.txt")
        self.write_manifest([item])
        with self.assertRaisesRegex(ValueError, "Unsafe path"):
            load_manifest(self.manifest)


if __name__ == "__main__":
    unittest.main()
