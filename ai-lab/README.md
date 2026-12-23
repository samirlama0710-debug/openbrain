# SAMIR AI Lab — Stage 2

This module has two distinct parts:
1. A small causal Transformer trained from random weights, for learning tokenization, embeddings, positional embeddings, masked self-attention, residual blocks, loss, gradients and generation.
2. A local OpenAI-compatible adapter that forwards chat requests to an Ollama model. This is the practical assistant-model path; the educational toy Transformer is not a capable chatbot.

## CPU-first setup
```bash
python -m venv .venv
# macOS/Linux: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cd ai-lab
python tiny_transformer.py --steps 300
python -m unittest -v
```
The checkpoint is saved to `checkpoints/tiny_transformer.pt`. Generated text will be poor because this model and dataset are intentionally small.

## Free Google Colab
Create a notebook at https://colab.research.google.com/, upload `tiny_transformer.py` and `test_tiny_transformer.py`, then run:
```python
!pip install torch
!python tiny_transformer.py --steps 300
!python -m unittest -v
```
GPU availability in Colab is not guaranteed; CPU is sufficient for this small experiment.

## Local assistant adapter
Install Ollama from https://ollama.com/, then download a small model that fits your machine. For example, after checking your available RAM:
```bash
ollama pull qwen2.5:0.5b
cd ai-lab
uvicorn assistant_api:app --host 127.0.0.1 --port 8000
```
Test `GET http://127.0.0.1:8000/health` and send an OpenAI-compatible request to `POST /v1/chat/completions`. The adapter binds to localhost. Do not expose it to the public internet. Set `SAMIR_AI_API_KEY` to require a bearer token. Never commit secrets.

## Important integration limitation
The current OpenBrain browser provider settings require HTTPS. This local adapter uses HTTP on localhost. Do not remove the HTTPS protection or expose the local server publicly to work around it. A secure same-origin backend or authenticated HTTPS deployment is needed for direct browser integration.

## Business validation
Interview five potential users about one repetitive workflow before choosing a product. Measure task time saved, answer accuracy against reviewed examples, cost per 100 requests, repeat usage, and willingness to pay.

## Next stage
Identify laptop hardware, add a subword tokenizer and a larger curated dataset, evaluate on held-out examples, and connect OpenBrain through a secure backend.
