import unittest, torch
from tiny_transformer import Tokenizer, TinyTransformer, train

class Tests(unittest.TestCase):
 def test_tokenizer(self):
  t=Tokenizer("hello AI"); self.assertEqual(t.decode(t.encode("hello AI")),"hello AI")
 def test_unknown_char(self):
  with self.assertRaises(ValueError): Tokenizer("abc").encode("z")
 def test_forward_shape_and_loss(self):
  m=TinyTransformer(12,block=8,width=16,heads=4,layers=1)
  x=torch.randint(0,12,(2,8)); y,loss=m(x,x)
  self.assertEqual(tuple(y.shape),(2,8,12)); self.assertTrue(torch.isfinite(loss))
 def test_block_limit(self):
  with self.assertRaises(ValueError): TinyTransformer(8,block=4,width=8,heads=2,layers=1)(torch.zeros((1,5),dtype=torch.long))
 def test_training_learns(self):
  _,_,h=train(("hello transformer attention. " * 100),steps=60,block=8,width=16,heads=2,layers=1)
  self.assertLess(h[-1]["train"],h[0]["train"])
 def test_generation(self):
  m=TinyTransformer(10,block=8,width=16,heads=2,layers=1)
  self.assertEqual(m.generate(torch.tensor([[1,2]]),5).shape[1],7)
if __name__=="__main__": unittest.main()
