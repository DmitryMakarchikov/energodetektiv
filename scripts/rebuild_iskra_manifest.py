#!/usr/bin/env python3
"""Пересобрать manifest.js из уже сгенерированных MP3 и каталога текстов."""
import json
import re
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "audio" / "iskra"
sys_path = ROOT / "scripts" / "generate_iskra_audio.py"

import importlib.util
spec = importlib.util.spec_from_file_location("gen", ROOT / "scripts" / "generate_iskra_audio.py")
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)

texts = gen.collect_all()
plain_to_id = {gen.normalize(t): gen.text_id(t) for t in texts}
files = {}
for mp3 in AUDIO_DIR.glob("*.mp3"):
    if mp3.stat().st_size >= 100:
        tid = mp3.stem
        files[tid] = mp3.name

manifest = {
    "engine": "edge-tts",
    "voice": gen.VOICE,
    "rate": gen.RATE,
    "pitch": gen.PITCH,
    "count": len(files),
    "files": files,
    "plainToId": plain_to_id,
}
(AUDIO_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
js = "/* автоген: scripts/rebuild_iskra_manifest.py */\n" f"window.ISKRA_TTS_MANIFEST = {json.dumps(manifest, ensure_ascii=False)};\n"
(ROOT / "js" / "tts" / "manifest.js").write_text(js, encoding="utf-8")
print(f"manifest: {len(files)} mp3, {len(plain_to_id)} текстов, покрытие: {sum(1 for p,t in plain_to_id.items() if t in files)}/{len(plain_to_id)}")