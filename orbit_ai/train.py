"""Train the experimental ORBIT GPT with optional BPE tokenization and validation."""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path

import torch

from orbit_ai.model import OrbitGPT
from orbit_ai.tokenizer import OrbitBPETokenizer


def encode_corpus(raw: str, tokenizer: OrbitBPETokenizer | None):
    values = tokenizer.encode(raw) if tokenizer else list(raw.encode("utf-8"))
    return torch.tensor(values, dtype=torch.long)


def load_corpus(path: Path, context: int, validation_fraction: float, tokenizer=None):
    if not path.exists():
        raise SystemExit(f"Corpus not found: {path}. Add licensed UTF-8 training text first.")
    raw = path.read_text(encoding="utf-8")
    if not raw.strip():
        raise SystemExit("Corpus is empty.")
    encoded = encode_corpus(raw, tokenizer)
    split_at = int(len(encoded) * (1.0 - validation_fraction))
    train_data, val_data = encoded[:split_at], encoded[split_at:]
    minimum = context + 2
    if len(train_data) < minimum or len(val_data) < minimum:
        raise SystemExit(
            f"Not enough encoded tokens for context={context}: train has {len(train_data)}, "
            f"validation has {len(val_data)}. Add more clean text or reduce context/"
            "validation fraction. The repository sample is only for pipeline checks."
        )
    return train_data, val_data, len(raw), len(encoded)


def get_batch(data: torch.Tensor, batch_size: int, context: int, device: str):
    starts = torch.randint(0, len(data) - context - 1, (batch_size,))
    x = torch.stack([data[i:i + context] for i in starts]).to(device)
    y = torch.stack([data[i + 1:i + context + 1] for i in starts]).to(device)
    return x, y


@torch.no_grad()
def estimate_loss(model, train_data, val_data, batch_size, context, device, eval_iters):
    model.eval()
    metrics = {}
    for name, data in (("train", train_data), ("validation", val_data)):
        losses = torch.empty(eval_iters)
        for i in range(eval_iters):
            x, y = get_batch(data, batch_size, context, device)
            _, loss = model(x, y)
            losses[i] = loss.item()
        mean_loss = losses.mean().item()
        metrics[name + "_loss"] = mean_loss
        metrics[name + "_perplexity"] = math.exp(min(mean_loss, 20.0))
    model.train()
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the experimental ORBIT language model.")
    parser.add_argument("--data", default="data/orbit_corpus.txt")
    parser.add_argument("--tokenizer", default="", help="Optional trained ORBIT BPE tokenizer JSON")
    parser.add_argument("--out", default="artifacts/orbit-1.pt")
    parser.add_argument("--steps", type=int, default=2000)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--context", type=int, default=128)
    parser.add_argument("--width", type=int, default=96)
    parser.add_argument("--layers", type=int, default=3)
    parser.add_argument("--heads", type=int, default=4)
    parser.add_argument("--dropout", type=float, default=0.1)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--validation-fraction", type=float, default=0.1)
    parser.add_argument("--eval-interval", type=int, default=100)
    parser.add_argument("--eval-iters", type=int, default=20)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    if args.steps < 1 or args.batch_size < 1 or args.context < 2:
        raise SystemExit("steps, batch-size, and context must be positive (context >= 2).")
    if not 0.05 <= args.validation_fraction <= 0.4:
        raise SystemExit("validation-fraction must be between 0.05 and 0.4.")
    if args.eval_interval < 1 or args.eval_iters < 1:
        raise SystemExit("eval-interval and eval-iters must be at least 1.")

    random.seed(args.seed)
    torch.manual_seed(args.seed)
    tokenizer = OrbitBPETokenizer.load(args.tokenizer) if args.tokenizer else None
    train_data, val_data, char_count, token_count = load_corpus(
        Path(args.data), args.context, args.validation_fraction, tokenizer
    )
    vocab_size = tokenizer.vocab_size if tokenizer else 256
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model_config = {
        "vocab_size": vocab_size,
        "context": args.context,
        "width": args.width,
        "layers": args.layers,
        "heads": args.heads,
        "dropout": args.dropout,
    }
    model = OrbitGPT(**model_config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr)
    history = []
    best_validation = float("inf")

    print(
        f"ORBIT training | device={device} | chars={char_count} | tokens={token_count} "
        f"| train_tokens={len(train_data)} | validation_tokens={len(val_data)} "
        f"| tokenizer={'BPE' if tokenizer else 'UTF-8 bytes'}"
    )
    for step in range(1, args.steps + 1):
        x, y = get_batch(train_data, args.batch_size, args.context, device)
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()

        if step == 1 or step % args.eval_interval == 0 or step == args.steps:
            metrics = estimate_loss(
                model, train_data, val_data, args.batch_size, args.context, device, args.eval_iters
            )
            metrics["step"] = step
            history.append(metrics)
            best_validation = min(best_validation, metrics["validation_loss"])
            print(
                f"step {step}/{args.steps} | train loss {metrics['train_loss']:.4f} "
                f"| val loss {metrics['validation_loss']:.4f} "
                f"| val ppl {metrics['validation_perplexity']:.2f}"
            )

    output = Path(args.out)
    output.parent.mkdir(parents=True, exist_ok=True)
    checkpoint = {
        "model": model.state_dict(),
        "config": model_config,
        "tokenizer": {
            "type": "byte_bpe" if tokenizer else "utf8_bytes",
            "merges": tokenizer.merges if tokenizer else [],
        },
        "training": {
            "steps": args.steps,
            "corpus": str(Path(args.data)),
            "corpus_chars": char_count,
            "token_count": token_count,
            "train_tokens": len(train_data),
            "validation_tokens": len(val_data),
            "validation_fraction": args.validation_fraction,
            "seed": args.seed,
            "device": device,
            "best_validation_loss": best_validation,
            "history": history,
        },
    }
    torch.save(checkpoint, output)
    metrics_path = output.with_suffix(".metrics.json")
    metrics_path.write_text(json.dumps(checkpoint["training"], ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved checkpoint: {output.resolve()}")
    print(f"Saved metrics: {metrics_path.resolve()}")


if __name__ == "__main__":
    main()
