import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "retrieval"))
from lexical import search


class RetrievalTests(unittest.TestCase):
    def setUp(self):
        self.records = [
            {"source": "docs/security.md", "chunk_index": 0, "text": "سياسات أمن المعلومات وحماية الحسابات"},
            {"source": "docs/team.md", "chunk_index": 0, "text": "ZERO DAY software engineering team"},
        ]

    def test_arabic_retrieval(self):
        results = search("حماية الحسابات", self.records)
        self.assertTrue(results)
        self.assertEqual(results[0]["source"], "docs/security.md")

    def test_english_retrieval(self):
        results = search("software engineering", self.records)
        self.assertTrue(results)
        self.assertEqual(results[0]["source"], "docs/team.md")

    def test_empty_query(self):
        self.assertEqual(search("!!!", self.records), [])


if __name__ == "__main__":
    unittest.main()
