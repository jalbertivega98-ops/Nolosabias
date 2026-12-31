import sys; sys.argv=['x','/dev/null']; sys.path.insert(0,'/home/user/uv/bl')
import compose as C
from PIL import Image, ImageDraw, ImageFilter
W,H=1080,1920
im=Image.open('/home/user/uv/frames/u13/0045.png').convert('RGB').resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
g=Image.new('L',(1,H)); [g.putpixel((0,y),int(max(0,1-y/900)*210)) for y in range(H)]
im=Image.composite(Image.new('RGB',(W,H),(5,8,16)),im,g.resize((W,H)))
d=ImageDraw.Draw(im)
COP=(214,140,90)
d.text((W//2,200),'N O   L O   S A B Í A S',font=C.mont(40),fill=COP,anchor='mm')
C.stext(d,(W//2,370),'LAS 12 UVAS',C.mont(130),(255,255,255),sh=6)
C.stext(d,(W//2,520),'EMPEZARON',C.mont(112),COP,sh=6)
C.stext(d,(W//2,650),'COMO BURLA',C.mont(112),COP,sh=6)
d.line((450,745,630,745),fill=COP,width=4)
C.stext(d,(W//2,810),'y 3 segundos por uva',C.inter(48,500),(255,255,255),sh=3)
im.save('/home/user/uv/out/portada.png')
