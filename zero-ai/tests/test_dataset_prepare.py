import json
import tempfile
import unittest
from pathlib import Path

from dataset.prepare_dataset import prepare


class DatasetPreparationTests(unittest.TestCase):
    def _fixture(self, root: Path, count: int = 3):
        source = root / "raw"
        source.mkdir()
        manifest = root / "manifest.jsonl"
        rows = []
        for index in range(count):
            path = f"doc-{index}.txt"
            (source / path).write_text(
                f"ZERO DAY owned training document number {index}. "
                + ("This original bilingual model research text is for internal team training. " * 8),
                encoding="utf-8",
            )
            rows.append({
                "path": path,
                "source": f"ZERO DAY original document {index}",
                "license": "ZERO-DAY-OWNED",
                "rights_confirmed": True,
                "model_training_allowed": True,
                "language": "en",
            })
        manifest.write_text("\n".join(json.dumps(row) for row in rows) + "\n", encoding="utf-8")
        return source, manifest

    def test_creates_non_empty_train_validation_test_splits(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source, manifest = self._fixture(root)
            report = prepare(source, manifest, root / "out", 42, 500, 50)
            self.assertEqual(report["documents_accepted"], 3)
            for split in ("train", "validation", "test"):
                self.assertTrue((root / "out" / split / "dataset.jsonl").is_file())
                self.assertTrue((root / "out" / split / "en.txt").is_file())

    def test_refuses_unconfirmed_training_rights(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source, manifest = self._fixture(root)
            rows = [json.loads(line) for line in manifest.read_text().splitlines()]
            for row in rows:
                row["model_training_allowed"] = False
            manifest.write_text("\n".join(json.dumps(row) for row in rows), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "No eligible training text"):
                prepare(source, manifest, root / "out", 42, 500, 50)

    def test_rejects_possible_secrets_and_personal_data(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source, manifest = self._fixture(root)
            rows = [json.loads(line) for line in manifest.read_text().splitlines()]
            (source / "doc-0.txt").write_text("api_key = \"supersecretcredential123456\" " * 10, encoding="utf-8")
            (source / "doc-1.txt").write_text("Contact person@example.com for the private details. " * 10, encoding="utf-8")
            manifest.write_text("\n".join(json.dumps(row) for row in rows), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "No eligible training text"):
                prepare(source, manifest, root / "out", 42, 500, 50)

    def test_prevents_path_traversal(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source, manifest = self._fixture(root)
            rows = [json.loads(line) for line in manifest.read_text().splitlines()]
            rows[0]["path"] = "../outside.txt"
            manifest.write_text("\n".join(json.dumps(row) for row in rows), encoding="utf-8")
            report = prepare(source, manifest, root / "out", 42, 500, 50)
            self.assertTrue(any(item["reason"] == "path_outside_input_root" for item in report["rejected_rows"]))


if __name__ == "__main__":
    unittest.main()
