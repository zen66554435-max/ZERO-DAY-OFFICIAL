import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "generation"))

from ollama_adapter import build_messages


class GenerationPromptTests(unittest.TestCase):
    def test_prompt_requires_grounding_and_bilingual_response(self):
        messages = build_messages("ما الموجود؟", [{"source": "README.md", "text": "Project overview"}])
        self.assertEqual(messages[0]["role"], "system")
        self.assertIn("Arabic or English", messages[0]["content"])
        self.assertIn("ONLY the supplied retrieved context", messages[0]["content"])
        self.assertIn("README.md", messages[1]["content"])

    def test_empty_question_is_rejected(self):
        with self.assertRaises(ValueError):
            build_messages("  ", [])

    def test_empty_context_is_explicit(self):
        messages = build_messages("Question", [])
        self.assertIn("(No retrieved context.)", messages[1]["content"])


if __name__ == "__main__":
    unittest.main()
