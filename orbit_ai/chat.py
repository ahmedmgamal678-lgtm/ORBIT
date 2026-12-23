"""Run a local ORBIT checkpoint; generation is local and corpus-dependent."""
from __future__ import annotations
import argparse
import torch
from orbit_ai.model import OrbitGPT
from orbit_ai.tokenizer import OrbitBPETokenizer


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", default="artifacts/orbit-1.pt")
    args = parser.parse_args()
    device = "cuda" if torch.cuda.is_available() else "cpu"
    saved = torch.load(args.checkpoint, map_location=device, weights_only=False)
    model = OrbitGPT(**saved["config"]).to(device)
    model.load_state_dict(saved["model"])
    model.eval()
    tokenizer_info = saved.get("tokenizer", {"type": "utf8_bytes", "merges": []})
    tokenizer = (
        OrbitBPETokenizer(tokenizer_info.get("merges", []))
        if tokenizer_info.get("type") == "byte_bpe" else None
    )
    print("ORBIT local prototype. Type /exit to quit. It only learns patterns in its training corpus.")
    while True:
        prompt = input("\nYou> ")
        if prompt.strip() == "/exit":
            break
        ids = tokenizer.encode(prompt) if tokenizer else list(prompt.encode("utf-8"))
        encoded = torch.tensor([ids], dtype=torch.long, device=device)
        output = model.generate(encoded, max_new_tokens=180, temperature=0.8)
        generated = output[0, encoded.shape[1]:].tolist()
        answer = tokenizer.decode(generated) if tokenizer else bytes(generated).decode("utf-8", errors="replace")
        print("ORBIT> " + answer)


if __name__ == "__main__":
    main()
