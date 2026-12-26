"""Phone-sized copies of the dessert pictures, so that phones decode a third of the pixels while scrolling.
Usage: python3 tools/small_pictures.py   (after tools/pictures.py has added or changed a picture)
Writes src/img/s-<name>.webp (longest side 560) and src/pictures.js, the size of every picture, which keeps its place on the page before it loads."""
import json, pathlib
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent / "src"
img, sizes = root / "img", {}
SKIP = ("t-", "s-", "room", "boxes")
for old in img.glob("s-*.webp"): old.unlink()
for f in sorted(img.glob("*.webp")):
    if f.name.startswith(SKIP): continue
    im = Image.open(f); w, h = im.size; k = 560 / max(w, h); small = 0
    if k < 0.75:
        small = round(w * k); im.resize((small, round(h * k)), Image.LANCZOS).save(img / f"s-{f.name}", quality=80, method=6)
    sizes[f.stem] = [w, h, small, int((img / f"t-{f.name}").exists())]
(root / "pictures.js").write_text("/* Written by tools/small_pictures.py: name: [width, height, width of the s- copy (0: none), has a t- thumbnail]. */\nwindow.SEREN_PICTURES = " + json.dumps(sizes, separators=(",", ":")) + ";\n")
print(len(sizes), "pictures")
