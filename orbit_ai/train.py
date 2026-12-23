"""Train the tiny ORBIT GPT from a UTF-8 text corpus. No hosted AI API is used."""
from __future__ import annotations
import argparse, json, random
from pathlib import Path
import torch
from orbit_ai.model import OrbitGPT

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", default="data/orbit_corpus.txt")
    parser.add_argument("--out", default="artifacts/orbit-1.pt")
    parser.add_argument("--steps", type=int, default=2000)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--context", type=int, default=128)
    parser.add_argument("--width", type=int, default=96)
    parser.add_argument("--layers", type=int, default=3)
    parser.add_argument("--heads", type=int, default=4)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    random.seed(args.seed); torch.manual_seed(args.seed)
    path = Path(args.data)
    if not path.exists(): raise SystemExit(f"Corpus not found: {path}. Add your licensed training text first.")
    raw = path.read_text(encoding="utf-8")
    if len(raw) < args.context + 2: raise SystemExit("Corpus is too small. Add substantially more clean text before training.")
    data = torch.tensor(list(raw.encode("utf-8")), dtype=torch.long)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = OrbitGPT(context=args.context, width=args.width, layers=args.layers, heads=args.heads).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr)
    model.train()
    for step in range(1, args.steps + 1):
        starts = torch.randint(0, len(data) - args.context - 1, (args.batch_size,))
        x = torch.stack([data[i:i+args.context] for i in starts]).to(device)
        y = torch.stack([data[i+1:i+args.context+1] for i in starts]).to(device)
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True); loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step == 1 or step % 100 == 0: print(f"step {step}/{args.steps} | loss {loss.item():.4f} | device {device}")
    output = Path(args.out); output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"model": model.state_dict(), "config": {"vocab_size":256,"context":args.context,"width":args.width,"layers":args.layers,"heads":args.heads}, "training": {"steps":args.steps,"corpus":str(path)}}, output)
    print(f"Saved checkpoint: {output.resolve()}")

if __name__ == "__main__": main()
