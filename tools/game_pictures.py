"""Cut the gelato swirl out of every cup picture (src/img/gelato-*.webp) for the game: src/img/g-<flavour>.webp.
All cups share one drawing, so the swirl is whatever changes from flavour to flavour. Run after adding a gelato picture."""
import glob, os
import numpy as np
from PIL import Image, ImageFilter

IMG = "src/img/"
names = sorted(os.path.basename(p)[7:-5] for p in glob.glob(IMG + "gelato-*.webp"))
cups = {n: Image.open(f"{IMG}gelato-{n}.webp").convert("RGBA") for n in names}
stack = np.stack([np.asarray(c, dtype=np.int16) for c in cups.values()])
spread = (stack[..., :3].max(0) - stack[..., :3].min(0)).max(-1) * (stack[..., 3].min(0) > 200)
edge = stack[..., 3].max(0) > 40
# in every column the swirl reaches from its top edge down to the last pixel that differs, above the rim of the cup
h, w = edge.shape
RIM = int(h * 0.47)
bottom = np.zeros(w, int)
for x in range(w):
    ys = np.nonzero(spread[:RIM, x] > 60)[0]
    bottom[x] = ys.max() + 1 if len(ys) > 8 else 0
xs = np.nonzero(bottom)[0]
curve = np.polyval(np.polyfit(xs, bottom[xs], 4), np.arange(w))
mask = np.zeros((h, w), np.uint8)
for x in range(xs.min(), xs.max() + 1):
    side = abs(2 * (x - xs.min()) / (xs.max() - xs.min()) - 1)
    mask[: int(min(curve[x], bottom[x] + 2) - 40 * side**3), x] = 255  # round underneath, so that swirls sit on each other
mask = Image.fromarray(mask).filter(ImageFilter.GaussianBlur(0.8))
for n, cup in cups.items():
    a = np.minimum(np.asarray(cup)[..., 3], np.asarray(mask))
    cup.putalpha(Image.fromarray(a))
    box = (xs.min(), 0, xs.max() + 1, int(bottom.max()) + 3)
    out = cup.crop(box)
    out.resize((360, round(out.height * 360 / out.width)), Image.LANCZOS).save(f"{IMG}g-{n}.webp", quality=84, method=6)
print(len(names), "swirls, box", box, "size", out.size)
