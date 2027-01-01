import sys; sys.argv=['x','/dev/null']; sys.path.insert(0,'/home/user/nie/bl')
import compose as C
from PIL import Image, ImageDraw, ImageFilter
W,H=1080,1920
im=Image.open('/home/user/nie/frames/n01/0040.png').convert('RGB').resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
g=Image.new('L',(1,H)); [g.putpixel((0,y),int(max(0,1-y/820)*225)) for y in range(H)]
im=Image.composite(Image.new('RGB',(W,H),(4,7,15)),im,g.resize((W,H)))
d=ImageDraw.Draw(im); COP=(214,140,90)
d.text((W//2,200),'N O   L O   S A B Í A S',font=C.mont(40),fill=COP,anchor='mm')
C.stext(d,(W//2,360),'¿POR QUÉ CADA',C.mont(104),(255,255,255),sh=6)
C.stext(d,(W//2,510),'COPO ES',C.mont(118),(255,255,255),sh=6)
C.stext(d,(W//2,670),'DISTINTO?',C.mont(130),COP,sh=6)
im.save('/home/user/nie/out/portada.png')
