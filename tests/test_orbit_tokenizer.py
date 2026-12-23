import tempfile
import unittest
from pathlib import Path

from orbit_ai.tokenizer import OrbitBPETokenizer


class OrbitBPETokenizerTests(unittest.TestCase):
    def test_round_trip_arabic_english_and_symbols(self):
        corpus = ("ORBIT مساعد ذكي باللغة العربية والإنجليزية.\n" * 20)
        tokenizer = OrbitBPETokenizer.train([corpus], vocab_size=300, min_frequency=2)
        sample = "مرحبًا ORBIT! 123 — test 🙂"
        self.assertEqual(tokenizer.decode(tokenizer.encode(sample)), sample)

    def test_unknown_text_uses_byte_fallback(self):
        tokenizer = OrbitBPETokenizer.train(["abc abc abc"], vocab_size=270)
        sample = "لغة جديدة 中文"
        self.assertEqual(tokenizer.decode(tokenizer.encode(sample)), sample)

    def test_save_load_preserves_encoding(self):
        tokenizer = OrbitBPETokenizer.train(["the the the orbit orbit"], vocab_size=280)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "tokenizer.json"
            tokenizer.save(path)
            loaded = OrbitBPETokenizer.load(path)
            sample = "the orbit"
            self.assertEqual(loaded.encode(sample), tokenizer.encode(sample))
            self.assertEqual(loaded.decode(loaded.encode(sample)), sample)

    def test_rejects_vocab_smaller_than_byte_fallback(self):
        with self.assertRaises(ValueError):
            OrbitBPETokenizer.train(["abc"], vocab_size=128)


if __name__ == "__main__":
    unittest.main()
