#!/usr/bin/env python3
"""Render the tour voiceover with Kokoro (kokoro-onnx).

Reads src/tour/script.json and writes public/audio/<id>.mp3, plus
src/tour/durations.json. Run it again after editing the script.
Use --only s04,s07 to redo single parts for a quick retake.

    python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
    .venv/bin/python scripts/generate-voiceover.py

Defaults point at ~/.cache/kokoro, the voice af_heart, and speed 0.96,
the same settings as the other demos. Needs ffmpeg on the PATH.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path.home() / ".cache" / "kokoro"

# The engine reads "Kamakshi" with a short first "a". These phonemes give
# "KAH-mahk-shee". Edit here if you pronounce it differently.
NAME_ENGINE = "kˈæmækʃi"
NAME_FIXED = "kˈɑːmɑːkʃi"

SENTENCE_GAP = 0.28  # seconds of silence between sentences
CLIP_TAIL = 0.45  # seconds of silence at the end of each clip


def split_sentences(text):
    parts = re.split(r"(?<=[.?!])\s+", text.strip())
    return [p for p in parts if p]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default=str(CACHE / "kokoro-v1.0.onnx"))
    ap.add_argument("--voices", default=str(CACHE / "voices-v1.0.bin"))
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--speed", type=float, default=0.96)
    ap.add_argument("--script", default=str(ROOT / "src/tour/script.json"))
    ap.add_argument("--out", default=str(ROOT / "public/audio"))
    ap.add_argument("--only", help="comma separated part ids to render")
    args = ap.parse_args()

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    segments = json.loads(Path(args.script).read_text())
    only = set(args.only.split(",")) if args.only else None

    kokoro = Kokoro(args.model, args.voices)
    tok = Tokenizer()

    durations_path = ROOT / "src/tour/durations.json"
    durations = json.loads(durations_path.read_text()) if durations_path.exists() else {}

    for seg in segments:
        if only and seg["id"] not in only:
            continue
        pieces = []
        sr = 24000
        for sentence in split_sentences(seg["text"]):
            phonemes = tok.phonemize(sentence, "en-us")
            if NAME_ENGINE in phonemes:
                phonemes = phonemes.replace(NAME_ENGINE, NAME_FIXED)
            audio, sr = kokoro.create(phonemes, voice=args.voice, speed=args.speed, lang="en-us", is_phonemes=True)
            pieces.append(audio)
            pieces.append(np.zeros(int(sr * SENTENCE_GAP), dtype=audio.dtype))
        pieces[-1] = np.zeros(int(sr * CLIP_TAIL), dtype=pieces[-1].dtype)
        clip = np.concatenate(pieces)

        wav = out / f"{seg['id']}.wav"
        mp3 = out / f"{seg['id']}.mp3"
        sf.write(wav, clip, sr)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "80k", str(mp3)],
            check=True,
        )
        wav.unlink()
        durations[seg["id"]] = round(len(clip) / sr, 2)
        print(f"{seg['id']}: {durations[seg['id']]:>6.2f}s", file=sys.stderr)

    durations_path.write_text(json.dumps(durations, indent=2) + "\n")
    print(f"total: {sum(durations.values()):.1f}s", file=sys.stderr)


if __name__ == "__main__":
    main()
