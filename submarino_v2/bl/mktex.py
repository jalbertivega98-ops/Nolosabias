# Texturas de pantallas (generadas con PIL, sin IA)
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math
F='/root/work/sub2/src/assets/fonts/Inter.ttf'
def font(s): return ImageFont.truetype(F,s)
random.seed(2)
# sonar waterfall
im=Image.new('RGB',(512,320),(2,10,8)); d=ImageDraw.Draw(im)
for y in range(320):
    for x in range(0,512,2):
        v=random.random()**6*120
        tr=math.exp(-((x-170-y*0.15)/6)**2)*200+math.exp(-((x-390+y*0.05)/4)**2)*140
        c=int(min(255,v+tr)); d.line([(x,y),(x+1,y)],fill=(c//4,c,c//2))
d.text((10,6),'SONAR PASIVO  ·  CASCADA',fill=(120,255,170),font=font(16))
im.save('/root/work/sub2/tex/sonar.png')
# nav / depth
im=Image.new('RGB',(512,320),(3,8,14)); d=ImageDraw.Draw(im)
for i in range(0,512,32): d.line([(i,0),(i,320)],fill=(10,30,45))
for j in range(0,320,32): d.line([(0,j),(512,j)],fill=(10,30,45))
pts=[(x,160+60*math.sin(x/70)+20*math.sin(x/23)) for x in range(0,512,4)]
d.line(pts,fill=(60,200,255),width=3)
d.text((10,8),'PROFUNDIDAD  -300 m',fill=(150,220,255),font=font(18)); d.text((10,290),'RUMBO 274°   12 NUDOS',fill=(150,220,255),font=font(16))
im.save('/root/work/sub2/tex/nav.png')
# panel de alarmas
im=Image.new('RGB',(512,320),(12,4,4)); d=ImageDraw.Draw(im)
for i in range(4):
    for j in range(6):
        on=random.random()<.35; c=(255,60,40) if on else (60,20,15)
        d.rounded_rectangle([20+j*80,30+i*70,80+j*80,80+i*70],8,fill=c)
im.save('/root/work/sub2/tex/alarm.png')
# lastre
im=Image.new('RGB',(512,320),(3,10,10)); d=ImageDraw.Draw(im)
for i in range(6):
    h=random.randint(40,200); d.rectangle([30+i*78,290-h,80+i*78,290],fill=(40,170,255)); d.rectangle([30+i*78,60,80+i*78,290],outline=(80,140,170),width=2)
d.text((10,8),'TANQUES DE LASTRE',fill=(150,220,255),font=font(18))
im.save('/root/work/sub2/tex/ballast.png')
print('ok')
