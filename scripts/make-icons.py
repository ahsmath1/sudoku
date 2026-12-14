"""Génère les icônes PNG de la PWA (Pillow). Usage : python3 scripts/make-icons.py"""
from PIL import Image, ImageDraw, ImageFont
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "public")
INK, LINE, TEAL, DARKTEAL = (18, 34, 43), (122, 160, 170), (31, 181, 192), (7, 42, 46)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"

def draw(size, rounded, content):
    s = size * 4  # sur-échantillonnage
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22) if rounded else 0, fill=INK)
    g = s * content                      # côté de la grille
    x0 = y0 = (s - g) / 2
    cell = g / 3
    # case centrale « retorse » mise en avant
    d.rounded_rectangle([x0 + cell + s * .01, y0 + cell + s * .01, x0 + 2 * cell - s * .01, y0 + 2 * cell - s * .01],
                        radius=int(s * .03), fill=TEAL)
    w = max(2, int(s * 0.012))
    for k in range(4):
        thick = w * 2 if k in (0, 3) else w
        d.line([x0 + k * cell, y0, x0 + k * cell, y0 + g], fill=LINE, width=thick)
        d.line([x0, y0 + k * cell, x0 + g, y0 + k * cell], fill=LINE, width=thick)
    font = ImageFont.truetype(FONT, int(cell * 0.78))
    d.text((x0 + 1.5 * cell, y0 + 1.5 * cell), "9", font=font, fill=DARKTEAL, anchor="mm")
    return img.resize((size, size), Image.LANCZOS)

def save(img, name):
    img.save(os.path.join(OUT, name), optimize=True)

save(draw(192, True, .68), "icon-192.png")
save(draw(512, True, .68), "icon-512.png")
save(draw(512, False, .52), "icon-maskable-512.png")   # zone de sécurité du masque
save(draw(180, False, .62), "apple-touch-icon.png")
print("icônes générées")
