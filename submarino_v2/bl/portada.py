"""Portada 1080x1920: python3 portada.py frame.png out.png"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
F = '/root/work/sub2/src/assets/fonts/'
src, out = sys.argv[1], sys.argv[2]
W, H = 1080, 1920
im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
im = ImageEnhance.Contrast(im).enhance(1.06)
# dark gradient top for legibility
grad = Image.new('L', (1, H))
for y in range(H):
    t = max(0.0, 1 - y / 900)
    grad.putpixel((0, y), int(235 * t ** 1.3))
shade = Image.new('RGB', (W, H), (6, 10, 20))
im = Image.composite(shade, im, grad.resize((W, H)))
d = ImageDraw.Draw(im)

def font(name, size, wght=None):
    f = ImageFont.truetype(F + name, size)
    if wght:
        try:
            f.set_variation_by_axes([wght])
        except Exception:
            pass
    return f

COP = (227, 163, 114)
def centered(text, y, f, fill, spacing=0, shadow=True):
    if spacing:
        chars = list(text)
        widths = [d.textlength(c, font=f) for c in chars]
        tw = sum(widths) + spacing * (len(chars) - 1)
        x = (W - tw) / 2
        for c, w in zip(chars, widths):
            d.text((x, y), c, font=f, fill=fill)
            x += w + spacing
        return
    tw = d.textlength(text, font=f)
    x = (W - tw) / 2
    if shadow:
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((x, y + 6), text, font=f, fill=(0, 0, 0, 170))
        sh = sh.filter(ImageFilter.GaussianBlur(10))
        im.paste(sh, (0, 0), sh)
    d.text((x, y), text, font=f, fill=fill)

centered('NO LO SABÍAS', 200, font('Montserrat.ttf', 36, 800), COP, spacing=14)
big = font('Montserrat.ttf', 94, 800)
centered('¿CÓMO FUNCIONA', 350, big, (255, 255, 255))
d = ImageDraw.Draw(im)
centered('UN SUBMARINO?', 465, big, COP)
d = ImageDraw.Draw(im)
d.line([(450, 610), (630, 610)], fill=COP, width=3)
centered('Bajamos a 300 metros con su comandante', 650, font('Inter.ttf', 36, 400), (240, 240, 240))
im.save(out)
print('ok', out)
