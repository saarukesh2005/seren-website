"""Turn the cut-out product pictures into the website's pictures (src/img).

Usage: python3 tools/pictures.py <picture-sources folder>
Needs Pillow. The folder (SEREN project files, website/picture-sources) holds, already enlarged 4x (how/up.py):
  cutouts/  <name>.png  desserts cut out of the portfolio, transparent around the food
  cut-open/ <name>-cut.png  the same desserts cut open, only from SEREN's own PDFs
  cups/     <name>.png  gelato flavours in the portfolio's SEREN cup, transparent
  scenes/   room.png, boxes.png  the shop and the packaging, from the portfolio
  drawn/    <name>.png  drawings for items the portfolio has no picture of, on cream paper
  kitchen/  zk-<name>.png  kitchen dishes: their transparency only marks where the food is
Every dessert is saved whole, with room around it, so no card cuts it off. t-<name>.webp is the small copy for lists.
"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter

OUT = "src/img"
THUMB = 280  # shown at up to 100 px, so sharp on phones and Macs with 3x screens
BIG = 1000
FLAT = ("fruit", "cookie", "bonbon", "bomb", "bar")  # their shadow is drawn by the page, because they move


def fit(im, w, h):
    k = min(w / im.width, h / im.height)
    out = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    if k > 1:  # the portfolio's pictures are small
        rgb = out.convert("RGB").filter(ImageFilter.UnsharpMask(1.6, 70, 2))
        rgb.putalpha(out.getchannel("A"))
        out = rgb
    return out


def stand(im):
    """The food standing on a table: a soft shadow under it and an even margin."""
    w, h = im.size
    m = round(max(w, h) * .05)
    out = Image.new("RGBA", (w + 2 * m, h + 2 * m))
    shade = Image.new("L", out.size)
    ImageDraw.Draw(shade).ellipse((m + w * .08, m + h * .86, m + w * .92, m + h * 1.02), fill=95)
    out.paste((60, 30, 20, 255), (0, 0), shade.filter(ImageFilter.GaussianBlur(m * .5)))
    out.putalpha(shade.filter(ImageFilter.GaussianBlur(m * .5)))
    return Image.alpha_composite(out, _pad(im, m))


def _pad(im, m):
    out = Image.new("RGBA", (im.width + 2 * m, im.height + 2 * m))
    out.paste(im, (m, m))
    return out


def thumb(im, name):
    small = fit(im, THUMB * .94, THUMB * .94)
    out = Image.new("RGBA", (THUMB, THUMB))
    out.paste(small, ((THUMB - small.width) // 2, (THUMB - small.height) // 2))
    save(out, f"t-{name}")


def save(im, name):
    im.save(f"{OUT}/{name}.webp", quality=84, method=5)


def named(folder):
    return [(os.path.basename(f)[:-4], Image.open(f)) for f in sorted(glob.glob(os.path.join(folder, "*.png")))]


def main(root):
    for name, im in named(f"{root}/cutouts"):
        if not name.startswith("pizza"):  # pizzas are only shown small
            save(fit(im if name.startswith(FLAT) else stand(im), BIG, BIG), name)
        thumb(im, name)
    for name, im in named(f"{root}/cut-open"):  # the same frame as the whole dessert, so that it opens on the spot
        save(fit(im if name.startswith(FLAT) else stand(im), BIG, BIG), name)
    for name, im in named(f"{root}/cups"):
        save(fit(im, 560, 740), f"gelato-{name}")
        thumb(im.crop(im.getbbox()), f"gelato-{name}")
    for name, im in named(f"{root}/drawn"):
        save(fit(im.convert("RGBA"), THUMB, THUMB).convert("RGB"), f"t-{name}")
    for name, im in named(f"{root}/scenes"):
        im = im.convert("RGB")
        wide = lambda w: im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        save(wide(1600), name)
        save(wide(2880), f"{name}-2x")  # for large and high-density screens
        if name == "room":  # out of focus, behind the arch on the opening screen
            save(wide(1000).filter(ImageFilter.GaussianBlur(7)), "room-soft")
    for f, im in named(f"{root}/kitchen"):
        x0, y0, x1, y1 = im.getchannel("A").point(lambda a: 255 if a > 128 else 0).getbbox()
        side = min(round(max(x1 - x0, y1 - y0) * 1.08), min(im.size))
        x = min(max((x0 + x1 - side) // 2, 0), im.width - side)
        y = min(max((y0 + y1 - side) // 2, 0), im.height - side)
        im.convert("RGB").crop((x, y, x + side, y + side)).resize((THUMB, THUMB), Image.LANCZOS).save(f"{OUT}/t-{f[3:]}.webp", quality=84, method=5)


main(sys.argv[1])
