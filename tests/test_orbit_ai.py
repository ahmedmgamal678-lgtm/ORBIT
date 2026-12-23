"""Small CPU-friendly smoke tests for the ORBIT model and corpus pipeline."""
import tempfile
import unittest
from pathlib import Path

import torch

from orbit_ai.model import OrbitGPT
from orbit_ai.train import get_batch, load_corpus
from orbit_ai.tokenizer import OrbitBPETokenizer


class OrbitModelTests(unittest.TestCase):
    def test_forward_returns_logits_and_loss(self):
        model = OrbitGPT(context=16, width=32, layers=1, heads=2, dropout=0.0)
        tokens = torch.randint(0, 256, (2, 16))
        logits, loss = model(tokens, tokens)
        self.assertEqual(tuple(logits.shape), (2, 16, 256))
        self.assertTrue(torch.isfinite(loss).item())

    def test_generate_preserves_prompt_and_adds_tokens(self):
        model = OrbitGPT(context=16, width=32, layers=1, heads=2, dropout=0.0)
        prompt = torch.tensor([[65, 66, 67]])
        generated = model.generate(prompt.clone(), max_new_tokens=4, top_k=5)
        self.assertEqual(tuple(generated.shape), (1, 7))
        self.assertTrue(torch.equal(generated[:, :3], prompt))

    def test_corpus_split_and_batch(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "corpus.txt"
            path.write_text(("ORBIT learns from text. " * 30), encoding="utf-8")
            train_data, val_data, chars, token_count = load_corpus(path, 16, 0.1)
            self.assertGreater(len(train_data), len(val_data))
            self.assertEqual(chars, len(path.read_text(encoding="utf-8")))
            self.assertEqual(token_count, len(path.read_bytes()))
            x, y = get_batch(train_data, 2, 16, "cpu")
            self.assertEqual(tuple(x.shape), (2, 16))
            self.assertTrue(torch.equal(x[:, 1:], y[:, :-1]))

    def test_bpe_corpus_uses_expanded_vocabulary(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "corpus.txt"
            raw = "ORBIT يتعلم العربية والإنجليزية. " * 30
            path.write_text(raw, encoding="utf-8")
            tokenizer = OrbitBPETokenizer.train([raw], vocab_size=300, min_frequency=2)
            train_data, val_data, chars, token_count = load_corpus(path, 8, 0.1, tokenizer)
            self.assertEqual(chars, len(raw))
            self.assertLess(token_count, len(raw.encode("utf-8")))
            self.assertLess(int(torch.max(train_data)), tokenizer.vocab_size)
            self.assertGreater(len(train_data), 0)
            self.assertGreater(len(val_data), 0)

    def test_rejects_too_small_validation_split(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "tiny.txt"
            path.write_text("too short", encoding="utf-8")
            with self.assertRaises(SystemExit):
                load_corpus(path, 16, 0.1)


if __name__ == "__main__":
    unittest.main()
