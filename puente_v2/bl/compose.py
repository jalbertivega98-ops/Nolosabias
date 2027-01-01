# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/pue/bl')
src=open('/home/user/pue/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
ns={}; exec(src[i:j],ns); SHOTS=ns['SHOTS']
FPS=24; W,H=1080,1920
FD='/home/user/uv/fonts/'
COP=(227,163,114); WH=(245,245,245); RED=(255,95,80); GRN=(170,215,90)
def setvar(f,w):
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
def mont(s,w=800): return setvar(ImageFont.truetype(FD+'Montserrat.ttf',s),w)
def inter(s,w=600): return setvar(ImageFont.truetype(FD+'Inter.ttf',s),w)
def ease(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def appear(t,t0=0.15,d=0.25): return ease((t-t0)/d)
def stext(d,xy,txt,font,fill,a=1.,anchor='mm',sh=4):
    x,y=xy; A=int(255*a)
    d.text((x+sh*.6,y+sh),txt,font=font,fill=(0,0,0,int(170*a)),anchor=anchor)
    d.text((x,y),txt,font=font,fill=fill+(A,),anchor=anchor)
def pill(d,xy,txt,font,fg=WH,bg=(10,14,22),a=1.,border=COP):
    if a<=0: return
    x,y=xy; bb=d.textbbox((x,y),txt,font=font,anchor='mm'); p=24
    d.rounded_rectangle([bb[0]-p,bb[1]-p*.7,bb[2]+p,bb[3]+p*.7],radius=18,fill=bg+(int(200*a),),outline=border+(int(255*a),),width=3)
    d.text((x,y),txt,font=font,fill=fg+(int(255*a),),anchor='mm')
def label(d,t,txt,y=330,size=50,a0=.12,col=WH,border=COP): pill(d,(W//2,y),txt,mont(size),fg=col,a=appear(t,a0),border=border)
def hud(name,t,dur):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    BLU=(130,200,255); ORG=(255,160,80)
    if name=='p01':
        stext(d,(W//2,330),'MÁS DE',mont(56),WH,appear(t,.05))
        stext(d,(W//2,450),'1 KILÓMETRO',mont(104),COP,appear(t,.3,.2))
        pill(d,(W//2,1480),'Y CUELGA DE SOLO DOS CABLES',mont(40),a=appear(t,2.2))
    elif name=='p02':
        stext(d,(W//2,330),'¿CÓMO AGUANTA?',mont(74),WH,appear(t,.05))
        pill(d,(W//2,450),'NO SE APOYA EN EL AGUA',mont(44),a=appear(t,1.25)*(1-appear(t,2.85,.2)))
        pill(d,(W//2,450),'CUELGA DE CIENTOS DE PÉNDOLAS',mont(40),fg=ORG,border=ORG,a=appear(t,2.95))
    elif name=='p03':
        label(d,t,'TODAS TIRAN DE LOS 2 CABLES',size=44)
        pill(d,(W//2,1480),'QUE PASAN POR ENCIMA DE LAS TORRES',mont(36),a=appear(t,1.6))
    elif name=='p04':
        stext(d,(W//2,320),'¿DE QUÉ ESTÁ HECHO?',mont(64),WH,appear(t,.05))
        pill(d,(W//2,440),'MILES DE ALAMBRES DE 5 mm',mont(44),a=appear(t,1.65))
        if t>5.1:
            v=int(27572*ease((t-5.15)/2.2))
            stext(d,(W//2,1440),f'{v:,}'.replace(',','.'),mont(130),COP,appear(t,5.1,.2))
            stext(d,(W//2,1560),'ALAMBRES EN CADA CABLE',mont(44),WH,appear(t,5.3))
            stext(d,(W//2,1630),'(Golden Gate)',inter(36,400),(200,200,205),appear(t,5.5))
    elif name=='p05':
        stext(d,(W//2,330),'EN FILA DARÍAN',mont(56),WH,appear(t,.05))
        stext(d,(W//2,450),'+ 3 VUELTAS',mont(110),COP,appear(t,.3,.2))
        stext(d,(W//2,560),'A LA TIERRA',mont(64),WH,appear(t,.5))
        pill(d,(W//2,1520),'≈ 129.000 km DE ALAMBRE',mont(44),a=appear(t,1.0))
    elif name=='p06':
        stext(d,(W//2,320),'¿ADÓNDE VA LA FUERZA?',mont(60),WH,appear(t,.05))
        pill(d,(W//2,440),'TORRES: EMPUJAN HACIA ABAJO',mont(40),fg=BLU,border=BLU,a=appear(t,1.45)*(1-appear(t,3.7,.2)))
        pill(d,(W//2,440),'ANCLAJES: AGUANTAN EL TIRÓN',mont(40),fg=ORG,border=ORG,a=appear(t,3.85))
    elif name=='p07':
        stext(d,(W//2,320),'EL PELIGRO:',mont(58),WH,appear(t,.1))
        stext(d,(W//2,430),'EL VIENTO',mont(104),BLU,appear(t,.35))
        pill(d,(W//2,1470),'TACOMA · 1940',mont(52),a=appear(t,2.9)*(1-appear(t,7.0,.15)))
        k=t-7.1
        if k>0:
            a=ease(k/.12); sc=1+.2*(1-ease(k/.15))
            stext(d,(W//2,1470),'¡SE VINO ABAJO!',mont(int(84*sc)),RED,a)
    elif name=='p08':
        label(d,t,'DESDE ENTONCES: TÚNEL DE VIENTO',size=40,col=BLU,border=BLU)
    elif name=='p09':
        stext(d,(W//2,320),'LAS TORRES',mont(70),WH,appear(t,.05))
        stext(d,(W//2,430),'NO SON PARALELAS',mont(70),COP,appear(t,.4))
        pill(d,(W//2,1440),'+ 4,1 cm MÁS SEPARADAS ARRIBA',mont(40),a=appear(t,3.85))
        stext(d,(W//2,1570),'PORQUE LA TIERRA ES CURVA',mont(48),BLU,appear(t,6.75))
        stext(d,(W//2,1700),'(inclinación exagerada)',inter(32,400),(190,190,195),appear(t,4.2))
    elif name=='p10':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'p01','p02','p04','p05','p07','p09','p10'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/pue/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='p10': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
            h=hud(name,t,dur); im.paste(h,(0,0),h)
            if name in FLASH and k<4:
                im=Image.blend(im,Image.new('RGB',(W,H),(255,240,225)),(1-k/4)**2*.5)
            yield im
if __name__=='__main__':
    out=sys.argv[1]
    cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
         '-vf',"hqdn3d=1.5:1.5:3:3,eq=contrast=1.05:saturation=1.08,colorbalance=rs=-0.03:bs=0.03:rh=0.04:bh=-0.03,vignette=PI/5,noise=alls=4:allf=t",
         '-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p',out]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for k,im in enumerate(frames()): p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait(); print('ok',k+1)
