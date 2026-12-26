import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, lines = sys.argv[1], sys.argv[2], sys.argv[3:]
im = Image.open(src).convert('RGBA')
ov = Image.new('RGBA', im.size, (0,0,0,0)); d = ImageDraw.Draw(ov)
for y in range(760): d.line([(0,y),(1080,y)], fill=(1,6,14,int(215*(1-y/760))))
im = Image.alpha_composite(im, ov)
def text(img, s, y, size, fill, glow=None):
    f = ImageFont.truetype('/home/user/hv/fonts/Montserrat.ttf', size); f.set_variation_by_axes([800])
    dd = ImageDraw.Draw(Image.new('RGBA', (1, 1))); w = dd.textlength(s, font=f)
    while w > 1000: size -= 4; f = ImageFont.truetype('/home/user/hv/fonts/Montserrat.ttf', size); f.set_variation_by_axes([800]); w = dd.textlength(s, font=f)
    x = (1080 - w) / 2; sh = Image.new('RGBA', img.size, (0,0,0,0)); ImageDraw.Draw(sh).text((x, y), s, font=f, fill=glow or (0,0,0,200)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img, sh); lay = Image.new('RGBA', img.size, (0,0,0,0)); ImageDraw.Draw(lay).text((x, y), s, font=f, fill=fill); return Image.alpha_composite(img, lay)
y = 150
for spec in lines:
    s, size, col = spec.split('|'); size = int(size)
    c = {'w': (244,247,251,255), 'c': (227,163,114,255), 'b': (127,224,255,255)}[col]
    im = text(im, s, y, size, c, None if col == 'w' else c[:3] + (170,)); y += int(size * 1.15)
im.convert('RGB').save(out)
