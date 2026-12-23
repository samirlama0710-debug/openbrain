import unittest
import torch
from tiny_language_model import TinyLanguageModel, Vocabulary, generate, make_examples, train

class TinyLanguageModelTests(unittest.TestCase):
    def test_vocabulary_round_trip(self):
        vocab = Vocabulary.from_text("hello")
        self.assertEqual(vocab.decode(vocab.encode("hello")), "hello")
    def test_unknown_character_is_rejected(self):
        vocab = Vocabulary.from_text("abc")
        with self.assertRaises(ValueError):
            vocab.encode("z")
    def test_dataset_shapes(self):
        vocab = Vocabulary.from_text("hello world")
        x, y = make_examples("hello world", vocab, 4)
        self.assertEqual(tuple(x.shape), (11, 4))
        self.assertEqual(tuple(y.shape), (11,))
    def test_model_output_shape(self):
        model = TinyLanguageModel(vocab_size=10, context_size=4)
        output = model(torch.zeros((3, 4), dtype=torch.long))
        self.assertEqual(tuple(output.shape), (3, 10))
    def test_training_reduces_loss(self):
        model, vocab, losses = train("hello world. hello AI. hello world.", steps=100, seed=2)
        self.assertGreater(len(vocab.chars), 5)
        self.assertLess(losses[-1], losses[0])
        self.assertTrue(generate(model, vocab, "hello", length=12).startswith("hello"))

if __name__ == "__main__":
    unittest.main()
