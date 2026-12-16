"""List every scene whose image files are all present in docs/art.
Day/night scenes need both NAME-day.webp and NAME-night.webp; fantasy
scenes need NAME.webp. Run from the repo root: python3 tools/build_manifest.py"""
import json, os, re

ART = "docs/art"
files = set(os.listdir(ART))
cfg = open("docs/config.js").read()
ready, waiting = [], []
for m in re.finditer(r'\{ id: "([\w-]+)"(.*?)\}', cfg, re.S):
    sid, rest = m.group(1), m.group(2)
    single = "single: true" in rest
    need = [f"{sid}.webp"] if single else [f"{sid}-day.webp", f"{sid}-night.webp"]
    missing = [f for f in need if f not in files]
    (waiting if missing else ready).append((sid, missing))
json.dump({"ext": "webp", "scenes": [s for s, _ in ready]}, open(f"{ART}/manifest.json", "w"), indent=1)
print("ready:", len(ready), " ".join(s for s, _ in ready))
print("waiting:", len(waiting))
for s, miss in waiting:
    print("  ", s, "needs", ", ".join(miss))

# Small previews for the scene picker (More > Scenes).
try:
    from PIL import Image
    os.makedirs(f"{ART}/thumbs", exist_ok=True)
    for sid, _ in ready:
        src = f"{ART}/{sid}-day.webp" if f"{sid}-day.webp" in files else f"{ART}/{sid}.webp"
        dst = f"{ART}/thumbs/{sid}.webp"
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
            Image.open(src).convert("RGB").resize((480, 270), Image.LANCZOS).save(dst, "WEBP", quality=80)
    print("thumbs ok")
except ImportError:
    print("thumbs skipped: pip install pillow")
