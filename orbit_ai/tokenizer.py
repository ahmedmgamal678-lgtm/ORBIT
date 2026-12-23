"""Deterministic byte-level BPE tokenizer for ORBIT experiments.

IDs 0..255 preserve every UTF-8 byte; learned merges use IDs >= 256.
This keeps arbitrary Arabic/English text losslessly representable.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable


class OrbitBPETokenizer:
    def __init__(self, merges: list[tuple[int, int]] | None = None):
        self.merges = list(merges or [])
        self.merge_ranks = {pair: rank for rank, pair in enumerate(self.merges)}
        self.vocab_size = 256 + len(self.merges)

    @classmethod
    def train(cls, texts: Iterable[str], vocab_size: int = 512, min_frequency: int = 2):
        if vocab_size < 256:
            raise ValueError("vocab_size must be at least 256 for byte fallback")
        if min_frequency < 1:
            raise ValueError("min_frequency must be positive")
        sequences = [list(text.encode("utf-8")) for text in texts if text]
        if not sequences:
            raise ValueError("Tokenizer training needs at least one non-empty text")
        merges: list[tuple[int, int]] = []
        next_id = 256
        while next_id < vocab_size:
            counts: dict[tuple[int, int], int] = {}
            for seq in sequences:
                for pair in zip(seq, seq[1:]):
                    counts[pair] = counts.get(pair, 0) + 1
            if not counts:
                break
            pair, frequency = max(counts.items(), key=lambda item: (item[1], item[0]))
            if frequency < min_frequency:
                break
            merges.append(pair)
            replaced = []
            for seq in sequences:
                out = []
                i = 0
                while i < len(seq):
                    if i + 1 < len(seq) and (seq[i], seq[i + 1]) == pair:
                        out.append(next_id)
                        i += 2
                    else:
                        out.append(seq[i])
                        i += 1
                replaced.append(out)
            sequences = replaced
            next_id += 1
        return cls(merges)

    def encode(self, text: str) -> list[int]:
        tokens = list(text.encode("utf-8"))
        while len(tokens) > 1:
            candidates = [
                (self.merge_ranks[(tokens[i], tokens[i + 1])], i)
                for i in range(len(tokens) - 1)
                if (tokens[i], tokens[i + 1]) in self.merge_ranks
            ]
            if not candidates:
                break
            _, index = min(candidates)
            pair = (tokens[index], tokens[index + 1])
            token_id = 256 + self.merge_ranks[pair]
            tokens[index:index + 2] = [token_id]
        return tokens

    def decode(self, token_ids: Iterable[int]) -> str:
        expanded: list[int] = []
        for token_id in token_ids:
            if 0 <= token_id < 256:
                expanded.append(token_id)
            elif 256 <= token_id < self.vocab_size:
                # Expand the merged token by replaying its merge history.
                expanded.extend(self._expand(token_id))
            else:
                raise ValueError(f"Unknown token ID: {token_id}")
        return bytes(expanded).decode("utf-8", errors="replace")

    def _expand(self, token_id: int) -> list[int]:
        left, right = self.merges[token_id - 256]
        def expand_one(value: int) -> list[int]:
            return [value] if value < 256 else self._expand(value)
        return expand_one(left) + expand_one(right)

    def save(self, path: str | Path) -> None:
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            json.dumps({"format": "orbit-byte-bpe-v1", "base_vocab_size": 256,
                        "merges": self.merges}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    @classmethod
    def load(cls, path: str | Path):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        if data.get("format") != "orbit-byte-bpe-v1" or data.get("base_vocab_size") != 256:
            raise ValueError("Unsupported ORBIT tokenizer format")
        merges = [tuple(pair) for pair in data.get("merges", [])]
        for index, pair in enumerate(merges):
            if len(pair) != 2 or any(not isinstance(x, int) or x < 0 or x >= 256 + index for x in pair):
                raise ValueError(f"Invalid merge at index {index}")
        return cls(merges)
