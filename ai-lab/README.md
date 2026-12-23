# SAMIR AI Lab — Stage 1: Train a tiny language model

This is the first hands-on experiment for learning how a language model works. It starts with randomly initialized neural-network weights, builds a character vocabulary, creates next-character training examples, calculates cross-entropy loss, and updates weights with AdamW.

**Important:** this is a tiny educational character-level model, not ChatGPT, not a general-purpose assistant, and not a commercially useful foundation model. Its purpose is to make the training loop understandable and measurable.

## Requirements
- Python 3.10+
- PyTorch 2.x

## Run locally
```bash
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell
.venv\\Scripts\\Activate.ps1
pip install torch
python tiny_language_model.py --steps 500
```

## Run tests
```bash
python -m unittest -v
```

## Try it in Google Colab
1. Open https://colab.research.google.com/ and create a new notebook.
2. Upload `tiny_language_model.py` and `test_tiny_language_model.py`, or clone this repository.
3. Run `!pip install torch` if PyTorch is unavailable.
4. Run `!python tiny_language_model.py --steps 500`.
5. Run `!python -m unittest -v`.

The free Colab runtime is temporary and GPU availability is not guaranteed. This small experiment is designed to run on CPU too.

## What you are learning
1. **Vocabulary:** turn each unique character into an integer ID.
2. **Training examples:** use the previous eight characters to predict the next one.
3. **Embedding:** turn integer IDs into trainable vectors.
4. **Neural network:** combine context vectors and produce scores for the next character.
5. **Loss:** cross-entropy measures how far predictions are from the correct next character.
6. **Backpropagation:** calculate gradients that indicate how weights should change.
7. **Optimizer:** AdamW updates the weights to reduce prediction error.
8. **Generation:** repeatedly predict and sample the next character.

## Experiments
- Change `--steps` to 100, 500, and 2,000. Compare final loss and generated text.
- Change `--seed-text` to a phrase that exists in the training corpus.
- Add more original training text to `DEFAULT_CORPUS` and compare results.
- Change the context window and embedding dimensions in the code.
- Keep a log of each experiment; do not judge a model only by one generated sample.

## Next stage
After understanding this model, move to tokenization, train/validation splits, a small Transformer, then connect a locally runnable open model to the OpenBrain application. The application should keep a provider interface so the model can be replaced without rewriting the UI.
