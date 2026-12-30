"""
Records the sample plan for "Read aloud" with Kokoro, an open voice model (Apache-2.0).
It reads scripts/voice-lines.json and writes public/voice. Only the built-in sample is recorded.

  pip install kokoro-onnx soundfile imageio-ffmpeg
  python scripts/record-voice.py MODEL.onnx VOICES.npz
"""
import json, pathlib, re, subprocess, sys

import imageio_ffmpeg
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "voice"
RATE = 24000
# Said the way a person would. The words on the screen do not change.
SAY = [
    (r"^PlainRx\b", "Plain R X"),
    (r"\b9 1 1\b", "nine one one"),
    (r"\b101\.5\b", "one hundred one point five"),
    (r"\bMarch 9, 2027 at 2:30 PM", "March ninth, twenty twenty-seven, at two thirty P M"),
    (r"\bDr\.", "Doctor"),
    (r"\bX-ray", "X ray"),
    (r"\bSTOP\b", "Stop"),
]
# The model guesses medicine names wrong. These are the usual US pronunciations. Add one for each new medicine.
MEDICINES = {
    "amoxicillin": "əmˌɑːksəsˈɪlɪn",
    "lisinopril": "laɪsˈɪnəpɹˌɪl",
    "albuterol": "ælbjˈuːɾɚɹˌɔːl",
    "ibuprofen": "ˌaɪbjuːpɹˈoʊfən",
    "prednisone": "pɹˈɛdnɪsˌoʊn",
}

kokoro = Kokoro(sys.argv[1], sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob("*.mp3"):
    old.unlink()

for url, text in json.loads((ROOT / "scripts" / "voice-lines.json").read_text()).items():
    words = text if re.search(r"[.?!]$", text) else text + "."
    for pattern, said in SAY:
        words = re.sub(pattern, said, words)
    sounds = kokoro.tokenizer.phonemize(words, "en-us")
    for name, right in MEDICINES.items():
        if name in words.lower():
            guess = kokoro.tokenizer.phonemize(name, "en-us").strip()
            if guess not in sounds:
                sys.exit(f"Could not set how to say {name} in: {words}")
            sounds = sounds.replace(guess, right)
    audio, _ = kokoro.create(sounds, voice="af_heart", speed=0.95, is_phonemes=True)
    loud = np.where(np.abs(audio) > 0.01)[0]
    audio = audio[max(0, loud[0] - 480) : loud[-1] + 2400].astype(float)
    audio[-1200:] *= np.linspace(1, 0, 1200)
    audio *= 0.11 / np.sqrt(np.mean(audio[np.abs(audio) > 0.01] ** 2))
    audio *= min(1, 0.89 / np.abs(audio).max())
    # The pause before the next line is part of the recording, so it also works on a locked phone.
    audio = np.concatenate([audio, np.zeros(int(RATE * 0.35))])
    wav = OUT / "line.wav"
    sf.write(wav, audio, RATE)
    subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", ROOT / f"public{url}"],
        check=True,
    )
    wav.unlink()
    print(f"{len(audio) / RATE:5.1f}s  {words}\n        {sounds}")
