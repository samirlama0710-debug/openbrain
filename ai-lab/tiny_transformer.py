"""Educational character-level causal Transformer, initialized from random weights."""
import argparse, json
from pathlib import Path
import torch
from torch import nn
from torch.nn import functional as F

CORPUS = ("Artificial intelligence learns patterns from examples. "
          "A transformer uses attention to process sequences. "
          "A language model predicts the next character from earlier characters. "
          "Training changes weights to reduce prediction error. "
          "Good AI products need evaluation, privacy, and useful outcomes. "
          "AI banauna data, code, testing ra patience chahincha. ") * 100

class Tokenizer:
    def __init__(self, text):
        if not text: raise ValueError("Text cannot be empty")
        self.chars = "".join(sorted(set(text)))
        self.stoi = {c:i for i,c in enumerate(self.chars)}
    def encode(self, text):
        try: return [self.stoi[c] for c in text]
        except KeyError as e: raise ValueError(f"Unknown character: {e.args[0]!r}") from e
    def decode(self, ids): return "".join(self.chars[i] for i in ids)

class Attention(nn.Module):
    def __init__(self, width, heads, block):
        super().__init__()
        if width % heads: raise ValueError("width must be divisible by heads")
        self.heads, self.dim = heads, width // heads
        self.qkv, self.proj = nn.Linear(width,3*width), nn.Linear(width,width)
        self.register_buffer("mask", torch.tril(torch.ones(block,block))[None,None,:,:])
    def forward(self,x):
        b,t,c=x.shape
        q,k,v=self.qkv(x).split(c,dim=-1)
        def shape(z): return z.view(b,t,self.heads,self.dim).transpose(1,2)
        q,k,v=map(shape,(q,k,v))
        a=(q@k.transpose(-2,-1))*self.dim**-0.5
        a=a.masked_fill(self.mask[:,:,:t,:t]==0,float("-inf")).softmax(-1)
        return self.proj((a@v).transpose(1,2).contiguous().view(b,t,c))

class Block(nn.Module):
    def __init__(self,width,heads,block):
        super().__init__()
        self.n1,self.n2=nn.LayerNorm(width),nn.LayerNorm(width)
        self.attn=Attention(width,heads,block)
        self.ff=nn.Sequential(nn.Linear(width,4*width),nn.GELU(),nn.Linear(4*width,width))
    def forward(self,x):
        x=x+self.attn(self.n1(x))
        return x+self.ff(self.n2(x))

class TinyTransformer(nn.Module):
    def __init__(self,vocab,block=64,width=64,heads=4,layers=2):
        super().__init__()
        if min(vocab,block,width,heads,layers)<1: raise ValueError("Dimensions must be positive")
        self.block=block
        self.token=nn.Embedding(vocab,width); self.pos=nn.Embedding(block,width)
        self.blocks=nn.Sequential(*[Block(width,heads,block) for _ in range(layers)])
        self.norm=nn.LayerNorm(width); self.head=nn.Linear(width,vocab)
    def forward(self,idx,targets=None):
        b,t=idx.shape
        if t>self.block: raise ValueError("Sequence exceeds block size")
        pos=torch.arange(t,device=idx.device)
        logits=self.head(self.norm(self.blocks(self.token(idx)+self.pos(pos))))
        loss=F.cross_entropy(logits.reshape(-1,logits.size(-1)),targets.reshape(-1)) if targets is not None else None
        return logits,loss
    @torch.no_grad()
    def generate(self,idx,count,temp=0.8):
        if temp<=0: raise ValueError("temperature must be positive")
        self.eval()
        for _ in range(count):
            logits,_=self(idx[:,-self.block:])
            nxt=torch.multinomial((logits[:,-1]/temp).softmax(-1),1)
            idx=torch.cat((idx,nxt),1)
        return idx

def batch(data,block,size):
    starts=torch.randint(len(data)-block,(size,))
    return (torch.stack([data[i:i+block] for i in starts]),
            torch.stack([data[i+1:i+block+1] for i in starts]))

@torch.no_grad()
def evaluate(model,data,block,size):
    model.eval(); x,y=batch(data,block,size); _,loss=model(x,y); model.train()
    return float(loss)

def train(text=CORPUS,steps=300,seed=7,block=64,width=64,heads=4,layers=2):
    if steps<1: raise ValueError("steps must be positive")
    torch.manual_seed(seed); tok=Tokenizer(text); ids=torch.tensor(tok.encode(text))
    split=int(len(ids)*.9); tr,va=ids[:split],ids[split:]
    if min(len(tr),len(va))<=block: raise ValueError("Add more text or reduce block size")
    model=TinyTransformer(len(tok.chars),block,width,heads,layers)
    opt=torch.optim.AdamW(model.parameters(),lr=3e-4); history=[]
    for step in range(steps):
        x,y=batch(tr,block,32); _,loss=model(x,y)
        opt.zero_grad(set_to_none=True); loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(),1.0); opt.step()
        if step==0 or (step+1)%max(1,steps//5)==0 or step==steps-1:
            history.append({"step":step+1,"train":evaluate(model,tr,block,32),"validation":evaluate(model,va,block,32)})
    return model,tok,history

def main():
    p=argparse.ArgumentParser(); p.add_argument("--steps",type=int,default=300); p.add_argument("--output",default="checkpoints/tiny_transformer.pt")
    a=p.parse_args(); model,tok,h=train(steps=a.steps)
    Path(a.output).parent.mkdir(parents=True,exist_ok=True)
    torch.save({"state_dict":model.state_dict(),"vocabulary":tok.chars,"config":{"block":64,"width":64,"heads":4,"layers":2}},a.output)
    prompt=torch.tensor([tok.encode("Artificial intelligence")])
    sample=tok.decode(model.generate(prompt,160)[0].tolist())
    print(json.dumps({"steps":a.steps,"last_metrics":h[-1],"checkpoint":a.output},indent=2))
    print("\nGenerated sample (toy model):\n"+sample)
if __name__=="__main__": main()
