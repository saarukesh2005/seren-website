"""Prepare the pictures from SEREN_Portfolio_Polished_30p.pdf (22 Dec 2026) for the website.

Usage: python3 tools/portfolio_images.py <portfolio.pdf> <folder with drawn pictures>
Needs PyMuPDF and Pillow. Numbers below are the picture's object number inside the PDF.
The second folder holds pictures for items the portfolio doesn't show (<name>.png).
"""
import io, os, sys
import pymupdf
from PIL import Image, ImageFilter

OUT = "src/img"
PAPER = (247, 239, 222)
CARDS = {  # name: (object, width/height of the card's frame)
    "bomb-tiramisu": (236, 1), "bomb-chocolate": (241, 1), "bomb-cheesecake": (246, 1), "bomb-vanilla": (251, 1), "bomb-hazelnut": (256, 1), "bomb-strawberry": (261, 1),
    "cookie-biscoff": (206, 1), "cookie-seasalt": (211, 1), "cookie-brownie": (216, 1), "cookie-triple": (221, 1), "cookie-hazelnut": (226, 1), "cookie-matcha": (231, 1),
    "fruit-pear": (30, 1), "fruit-banana": (81, 1), "fruit-blueberry": (86, 1), "fruit-coffee": (91, 1), "fruit-coconut": (96, 1), "fruit-mango": (101, 1), "fruit-almond": (106, 1),
    "fruit-raspberry": (111, 1), "fruit-cocoa": (116, 1), "fruit-peanut": (121, 1),
    "choux-almond": (126, 4 / 3), "choux-matcha": (131, 4 / 3),
    "ent-hazelnut": (136, 4 / 3), "ent-blossom": (141, 4 / 3), "ent-whitebiscoff": (146, 4 / 3), "ent-tiramisu": (151, 4 / 3),
    "croissant-butter": (156, 4 / 3), "croissant-almond": (161, 4 / 3), "croissant-chocolat": (166, 4 / 3), "croissant-suisse": (171, 4 / 3),
    "madeleine-doree": (176, 4 / 3), "madeleine-pistachio": (181, 4 / 3), "madeleine-chocolate": (186, 4 / 3),
    "fleurs-vanilla": (191, 4 / 3), "fleurs-pistachio": (196, 4 / 3), "fleurs-chocolate": (201, 4 / 3),
    "toast-hazelnut": (456, 4 / 3), "toast-strawberry": (461, 4 / 3), "toast-classic": (466, 4 / 3), "arancini": (471, 4 / 3),
    "sando-chicken": (481, 16 / 10), "sando-mushroom": (487, 16 / 10),
    "slab-garlic": (493, 16 / 10), "slab-pepper": (499, 16 / 10), "slab-paneer": (505, 16 / 10), "slab-veg": (511, 16 / 10),
    "pizza-pepper": (523, 1), "pizza-paneer": (535, 1), "pizza-margherita": (547, 1), "onion-dip": (476, 1), "bonbon-box": (563, 1),
}
LOW = ("toast", "croissant-chocolat", "croissant-suisse", "bomb", "ent-whitebiscoff")
SWATCHES = {  # gelato close-ups
    "coconut": 266, "pistachio": 271, "fior-di-latte": 276, "hazelnut": 281, "dark-chocolate": 286, "vanilla-bean": 291, "chikoo": 296, "strawberry": 301,
    "jackfruit": 306, "lotus-biscoff": 311, "banoffee-pecan": 316, "peach": 321, "salted-caramel": 326, "mango-cream-cheese": 331, "filter-coffee": 336, "pineapple": 341,
    "toasted-white": 346, "strawberry-cheesecake": 351, "malai-saffron": 356, "amarena": 361, "almond-praline": 366, "lychee-raspberry": 371, "fig-almond": 376,
    "sorbet-mango": 431, "sorbet-peach": 436, "sorbet-strawberry-mint": 441, "sorbet-pineapple": 446, "sorbet-cioccolato": 451,
}
BARS = {"hazelnut": (381, 386), "malai": (391, 396), "vanilla": (401, 406), "dark-caramel": (411, 416), "white-raspberry": (421, 426)}


def picture(doc, xref):
    """One picture as RGB. Cut-out pictures are placed on the same cream paper the others have."""
    pix = pymupdf.Pixmap(doc, xref)
    if pix.n - pix.alpha > 3:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    kind, value = doc.xref_get_key(xref, "SMask")
    if kind != "xref":
        w, h = im.size
        return im.crop((round(w * .015), round(h * .015), round(w * .985), round(h * .985)))  # scan edges
    mask = pymupdf.Pixmap(doc, int(value.split()[0]))
    alpha = Image.frombytes("L", (mask.width, mask.height), mask.samples).resize(im.size)
    solid = alpha.point(lambda a: 255 if a > 200 else 0)
    x0, y0, x1, y1 = solid.filter(ImageFilter.MedianFilter(9)).getbbox()  # ignores faint specks around the food
    pad = round((x1 - x0) * .07)
    box = (x0 - pad, y0 - pad, x1 + pad, y1 + pad)
    paper = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), PAPER)
    paper.paste(im.crop(box), (0, 0), alpha.crop(box))
    return paper


def frame(im, ratio, low=False):
    """Widens or heightens the picture with its own paper colour, faded in, so no food is cropped away.
    low=True keeps the picture at the bottom: for food that already touches the lower edge."""
    w, h = im.size
    if abs(w / h - ratio) < .02:
        return im
    W, H = (round(h * ratio), h) if w / h < ratio else (w, round(w / ratio))
    x, y = (W - w) // 2, H - h if low else (H - h) // 2
    rim = Image.new("RGB", (w * 2 + h * 2, 1))
    for at, strip in ((0, im.crop((0, 0, w, 1))), (w, im.crop((0, h - 1, w, h))), (2 * w, im.crop((0, 0, 1, h)).rotate(90, expand=True)), (2 * w + h, im.crop((w - 1, 0, w, h)).rotate(90, expand=True))):
        rim.paste(strip, (at, 0))
    pixels = sorted(rim.get_flattened_data(), key=sum)
    out = Image.new("RGB", (W, H), pixels[len(pixels) * 6 // 10])
    fade = round(min(w, h) * .09)
    mask = Image.new("L", (w, h), 255)
    px = mask.load()
    for j in range(h):
        for i in range(w):
            d = fade
            if x > 0: d = min(d, i, w - 1 - i)
            if y > 0: d = min(d, j, d if low else h - 1 - j)
            if d < fade:
                t = d / fade
                px[i, j] = round(255 * t * t * (3 - 2 * t))
    out.paste(im, (x, y), mask)
    return out


def save(im, name, longest):
    k = longest / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if k > 1:
        im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
    im.save(f"{OUT}/{name}.webp", quality=84, method=6)


def thumb(im, name):
    s = min(im.size)
    x, y = (im.width - s) // 2, (im.height - s) // 2
    save(im.crop((x, y, x + s, y + s)), f"t-{name}", 176)


def main(pdf, drawn):
    doc = pymupdf.open(pdf)
    for name, (xref, ratio) in CARDS.items():
        im = picture(doc, xref)
        if not name.startswith(("pizza", "onion", "bonbon-box")):  # those are only shown small
            save(frame(im, ratio, name.startswith(LOW)), name, 900)
        thumb(frame(im, 1, name.startswith(LOW)), name)
    for name, xref in SWATCHES.items():
        im = picture(doc, xref)
        s = min(im.size)
        x, y = (im.width - s) // 2, (im.height - s) // 2
        save(im.crop((x, y, x + s, y + s)), f"gelato-{name}", 280)
    for name, (whole, bitten) in BARS.items():
        out = Image.new("RGB", (640, 640), "white")
        for im, left in ((picture(doc, whole), 0), (picture(doc, bitten), 300)):
            room = 300 if left == 0 else 330
            k = min(room / im.width, 560 / im.height)
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            out.paste(im, (left + (room - im.width) // 2, (640 - im.height) // 2))
        save(out, f"bar-{name}", 480)
    for f in sorted(os.listdir(drawn)):
        thumb(Image.open(os.path.join(drawn, f)).convert("RGB"), f[:-4])
    for name in ("croquettes", "charred-pizza", "brochette", "burrata", "risotto-charcoal", "risotto-prawn", "parmigiana", "lasagna", "supreme", "quail", "wings"):
        thumb(Image.open(f"{OUT}/{name}.webp").convert("RGB"), name)


main(sys.argv[1], sys.argv[2])
