"""A tiny character-level language model trained from random initialization.

This is an educational model, not a production assistant or a foundation model.
"""
from __future__ import annotations
import argparse
import json
from dataclasses import dataclass
from pathlib import Path
import torch
from torch import nn

DEFAULT_CORPUS = """
Artificial intelligence is software that learns patterns from examples.
A neural network contains layers of numbers called weights.
Training changes the weights to reduce prediction errors.
The model reads characters and predicts the next character.
A dataset is a collection of examples used for learning.
Python helps builders experiment with machine learning.
A useful AI product solves a real problem for a real customer.
Good products need reliable answers, privacy, testing, and clear value.
The cost of an AI service includes computing, storage, and support.
Start small, measure results, learn from users, and improve the system.
Samir is learning to build AI systems step by step.
AI banauna data, code, testing ra patience chahincha.
Sano model bata suru gara, ani bistarai improve gara.
""".strip()

@dataclass(frozen=True)
class Vocabulary:
    chars: str
    @classmethod
    def from_text(cls, text: str) -> "Vocabulary":
        if not text:
            raise ValueError("Training text must not be empty")
        return cls("".join(sorted(set(text))))
    def encode(self, text: str) -> list[int]:
        lookup = {char: index for index, char in enumerate(self.chars)}
        try:
            return [lookup[char] for char in text]
        except KeyError as exc:
            raise ValueError(f"Character not in vocabulary: {exc.args[0]!r}") from exc
    def decode(self, ids: list[int]) -> str:
        return "".join(self.chars[index] for index in ids)

class TinyLanguageModel(nn.Module):
    """Predict the next character from a short window of previous characters."""
    def __init__(self, vocab_size: int, context_size: int = 8, embedding_size: int = 24, hidden_size: int = 96):
        super().__init__()
        self.context_size = context_size
        self.embedding = nn.Embedding(vocab_size, embedding_size)
        self.network = nn.Sequential(
            nn.Linear(context_size * embedding_size, hidden_size),
            nn.Tanh(),
            nn.Linear(hidden_size, vocab_size),
        )
    def forward(self, inputs: torch.Tensor) -> torch.Tensor:
        embedded = self.embedding(inputs)
        return self.network(embedded.reshape(inputs.shape[0], -1))

def make_examples(text: str, vocab: Vocabulary, context_size: int) -> tuple[torch.Tensor, torch.Tensor]:
    encoded = torch.tensor(vocab.encode(text), dtype=torch.long)
    if len(encoded) <= context_size:
        raise ValueError("Training text must be longer than the context window")
    padded = torch.cat([torch.zeros(context_size, dtype=torch.long), encoded])
    inputs, targets = [], []
    for position in range(context_size, len(padded)):
        inputs.append(padded[position-context_size:position])
        targets.append(padded[position])
    return torch.stack(inputs), torch.stack(targets)

def train(text: str = DEFAULT_CORPUS, steps: int = 500, seed: int = 7):
    if steps < 1:
        raise ValueError("steps must be at least 1")
    torch.manual_seed(seed)
    context_size = 8
    vocab = Vocabulary.from_text(text)
    inputs, targets = make_examples(text, vocab, context_size)
    model = TinyLanguageModel(len(vocab.chars), context_size)
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.01)
    losses = []
    model.train()
    for step in range(steps):
        logits = model(inputs)
        loss = nn.functional.cross_entropy(logits, targets)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        if step == 0 or (step + 1) % max(1, steps // 10) == 0:
            losses.append(float(loss.detach()))
    return model, vocab, losses

def generate(model: TinyLanguageModel, vocab: Vocabulary, seed_text: str = "AI", length: int = 240, temperature: float = 0.8) -> str:
    if length < 0:
        raise ValueError("length cannot be negative")
    if temperature <= 0:
        raise ValueError("temperature must be greater than zero")
    model.eval()
    ids = vocab.encode(seed_text) if seed_text else [0]
    with torch.no_grad():
        for _ in range(length):
            context = ([0] * model.context_size + ids)[-model.context_size:]
            logits = model(torch.tensor([context], dtype=torch.long))[0] / temperature
            next_id = int(torch.multinomial(torch.softmax(logits, dim=-1), 1))
            ids.append(next_id)
    return vocab.decode(ids)

def main():
    parser = argparse.ArgumentParser(description="Train a tiny language model from random weights")
    parser.add_argument("--steps", type=int, default=500)
    parser.add_argument("--seed-text", default="AI")
    parser.add_argument("--length", type=int, default=240)
    parser.add_argument("--output", type=Path, default=Path("tiny_model.pt"))
    args = parser.parse_args()
    model, vocab, losses = train(steps=args.steps)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"model_state": model.state_dict(), "vocabulary": vocab.chars, "context_size": model.context_size}, args.output)
    print(json.dumps({"steps": args.steps, "vocabulary_size": len(vocab.chars), "initial_loss": losses[0], "final_loss": losses[-1], "model_file": str(args.output)}, indent=2))
    print("\n--- Generated sample (expect imperfect text) ---")
    print(generate(model, vocab, args.seed_text, args.length))

if __name__ == "__main__":
    main()
