"""Local-only OpenAI-compatible adapter forwarding chat requests to Ollama."""
import os, secrets
from typing import Literal
import httpx
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

OLLAMA_URL=os.getenv("OLLAMA_URL","http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL=os.getenv("OLLAMA_MODEL","qwen2.5:0.5b")
API_KEY=os.getenv("SAMIR_AI_API_KEY","")
app=FastAPI(title="SAMIR AI Local Adapter",version="0.1.0")

class Message(BaseModel):
 role: Literal["system","user","assistant"]
 content: str=Field(min_length=1,max_length=12000)
class ChatRequest(BaseModel):
 model: str="samir-local"
 messages: list[Message]=Field(min_length=1,max_length=30)
 temperature: float=Field(default=.7,ge=0,le=2)
 max_tokens: int=Field(default=400,ge=1,le=2000)

def authorize(header):
 if API_KEY and (not header or not secrets.compare_digest(header,"Bearer "+API_KEY)):
  raise HTTPException(401,"Invalid or missing API key")

@app.get("/health")
async def health(): return {"status":"ok","provider":"ollama","model":OLLAMA_MODEL}

@app.post("/v1/chat/completions")
async def completions(req:ChatRequest,authorization:str|None=Header(default=None)):
 authorize(authorization)
 payload={"model":OLLAMA_MODEL,"messages":[m.model_dump() for m in req.messages],
          "stream":False,"options":{"temperature":req.temperature,"num_predict":req.max_tokens}}
 try:
  async with httpx.AsyncClient(timeout=90) as client:
   response=await client.post(OLLAMA_URL+"/api/chat",json=payload); response.raise_for_status()
   data=response.json()
 except httpx.HTTPError as exc:
  raise HTTPException(502,"Local Ollama request failed; check that Ollama is running and the model is installed.") from exc
 content=data.get("message",{}).get("content","")
 if not isinstance(content,str) or not content.strip(): raise HTTPException(502,"Ollama returned an empty response")
 return {"id":"samir-local-chat","object":"chat.completion","created":0,"model":req.model,
         "choices":[{"index":0,"message":{"role":"assistant","content":content},"finish_reason":"stop"}]}
