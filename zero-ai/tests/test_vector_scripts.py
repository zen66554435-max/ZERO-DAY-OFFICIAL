import ast
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class VectorScriptTests(unittest.TestCase):
    def test_vector_scripts_are_valid_python(self):
        for relative in ("retrieval/build_vector_index.py", "retrieval/search_vector.py", "evaluation/eval_retrieval.py"):
            ast.parse((ROOT / relative).read_text(encoding="utf-8"))

    def test_eval_fixture_is_bilingual(self):
        cases = json.loads((ROOT / "data/eval/retrieval_cases.json").read_text(encoding="utf-8"))
        self.assertEqual({case["language"] for case in cases}, {"ar", "en"})

if __name__ == "__main__":
    unittest.main()
