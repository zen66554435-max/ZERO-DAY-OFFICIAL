import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ingestion"))
from build_corpus import build_records, split_text


class ChunkingTests(unittest.TestCase):
    def test_empty_text(self):
        self.assertEqual(split_text(" \n "), [])

    def test_chunks_respect_limit(self):
        chunks = split_text(("كلمة ZERO DAY knowledge " * 150), 300, 40)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk) <= 300 for chunk in chunks))

    def test_overlap_preserves_context(self):
        chunks = split_text(" ".join(f"word{i}" for i in range(100)), 150, 30)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(set(chunks[0].split()[-2:]) & set(chunks[1].split()[:5]))

    def test_repository_scan_skips_env_and_binary(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "README.md").write_text("ZERO DAY cybersecurity knowledge", encoding="utf-8")
            (root / ".env").write_text("API_KEY=super-secret-value-12345", encoding="utf-8")
            (root / "image.md").write_bytes(b"\x00binary")
            records = build_records(root, 300, 20)
            self.assertEqual([record["source"] for record in records], ["README.md"])
            self.assertNotIn("super-secret", records[0]["text"])


if __name__ == "__main__":
    unittest.main()
