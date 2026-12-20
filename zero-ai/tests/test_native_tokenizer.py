import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from native.tokenizer import BOS, EOS, ByteTokenizer, VOCAB_SIZE


class NativeTokenizerTests(unittest.TestCase):
    def test_round_trip_arabic_and_english(self):
        tokenizer = ByteTokenizer()
        text = "ZERO AI — مرحباً بالعالم"
        self.assertEqual(tokenizer.decode(tokenizer.encode(text)), text)

    def test_special_tokens_and_vocab(self):
        tokenizer = ByteTokenizer()
        self.assertEqual(VOCAB_SIZE, 258)
        self.assertEqual(tokenizer.encode("A"), [BOS, 65, EOS])
        self.assertEqual(tokenizer.decode([BOS, 65, EOS]), "A")

    def test_invalid_token_rejected(self):
        with self.assertRaises(ValueError):
            ByteTokenizer().decode([999])


if __name__ == "__main__":
    unittest.main()
