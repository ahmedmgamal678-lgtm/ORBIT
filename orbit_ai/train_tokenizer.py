"""Train and save ORBIT's experimental byte-level BPE tokenizer."""
from __future__ import annotations
import argparse
from pathlib import Path
from orbit_ai.tokenizer import OrbitBPETokenizer


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", default="data/orbit_corpus.txt")
    parser.add_argument("--out", default="artifacts/orbit-tokenizer.json")
    parser.add_argument("--vocab-size", type=int, default=512)
    parser.add_argument("--min-frequency", type=int, default=2)
    args = parser.parse_args()
    path = Path(args.data)
    if not path.exists():
        raise SystemExit(f"Corpus not found: {path}")
    text = path.read_text(encoding="utf-8")
    if not text.strip():
        raise SystemExit("Corpus is empty.")
    tokenizer = OrbitBPETokenizer.train([text], args.vocab_size, args.min_frequency)
    tokenizer.save(args.out)
    sample = "ORBIT يتعلم العربية والإنجليزية."
    ids = tokenizer.encode(sample)
    print(f"Saved tokenizer: {Path(args.out).resolve()}")
    print(f"Vocabulary: {tokenizer.vocab_size} | sample tokens: {len(ids)}")
    print(f"Round-trip: {tokenizer.decode(ids)}")


if __name__ == "__main__":
    main()
