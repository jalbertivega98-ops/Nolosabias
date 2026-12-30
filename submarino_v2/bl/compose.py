# Montaje: escala a 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes; salida a ffmpeg.
import sys, os, json, math, subprocess, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/root/work/sub2/bl')
TL=json.load(open('/root/work/sub2/orig/submarino/audio/tl.json'))
src=open('/root/work/sub2/bl/shots.py').read(); i=src.index('SHOTS=['); j=src.index(']\n',i)+1
ns={'TL':TL}; exec(src[i:j],ns); SHOTS=ns['SHOTS']
FPS=24; W,H=1080,1920
FD='/root/work/sub2/src/assets/fonts/'
def F(name,size): return ImageFont.truetype(FD+name,size)
MB=lambda s: F('Montserrat.ttf',s); IN=lambda s: F('Inter.ttf',s)
COP=(227,163,114); COP2=(240,140,80); CY=(110,210,255); WH=(245,245,245)
def setvar(font,w):
    try: font.set_variation_by_axes([w])
    except Exception: pass
    return font
def mont(s,w=800): return setvar(MB(s),w)
def inter(s,w=600): return setvar(IN(s),w)
def ease(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def fmt(v): return f"{int(round(v)):,}".replace(',','.')
def shadow_text(d,xy,txt,font,fill,anchor='mm',sh=4,a=255):
    x,y=xy
    d.text((x+sh*0.6,y+sh),txt,font=font,fill=(0,0,0,int(170*a/255)),anchor=anchor)
    d.text((x,y),txt,font=font,fill=fill+(a,),anchor=anchor)
def pill(d,xy,txt,font,fg=WH,bg=(8,20,30),a=1.0,anchor='mm',border=COP):
    x,y=xy; bb=d.textbbox((x,y),txt,font=font,anchor=anchor)
    pad=22
    d.rounded_rectangle([bb[0]-pad,bb[1]-pad*0.7,bb[2]+pad,bb[3]+pad*0.7],radius=18,fill=bg+(int(200*a),),outline=border+(int(255*a),),width=3)
    d.text((x,y),txt,font=font,fill=fg+(int(255*a),),anchor=anchor)
def appear(t,t0=0.15,d=0.25): return ease((t-t0)/d)
def counter(d,t,dur,v0,v1,unit,label,y=360,col=COP,t0=0.1,t1=None):
    t1=t1 or dur*0.8; a=appear(t,t0)
    v=v0+(v1-v0)*ease((t-t0)/max(.01,t1-t0))
    shadow_text(d,(W//2,y),fmt(v)+unit,mont(150),col,a=int(255*a))
    if label: shadow_text(d,(W//2,y+110),label,inter(44,600),WH,a=int(255*a))
def label(d,t,txt,y=300,size=52,a0=0.15,col=WH):
    a=appear(t,a0); pill(d,(W//2,y),txt,mont(size,800),fg=col,a=a)
def depth(d,t,m,a0=0.0):
    a=appear(t,a0,0.2)
    pill(d,(W-70,150),f"−{m} m",inter(40,700),fg=CY,a=a,anchor='rm',border=CY)
def bars(d,t,items,y=330,maxw=760,a0=0.15):
    """items: (texto, valor 0..1 objetivo, color, texto valor)"""
    a=appear(t,a0)
    for k,(name,val,col,vt) in enumerate(items):
        yy=y+k*150; p=ease((t-a0-0.1*k)/0.9)
        d.text((160,yy-48),name,font=inter(40,700),fill=WH+(int(255*a),),anchor='lm')
        d.rounded_rectangle([160,yy,160+maxw,yy+44],radius=22,fill=(10,20,30,int(170*a)))
        d.rounded_rectangle([160,yy,160+max(44,int(maxw*val*p)),yy+44],radius=22,fill=col+(int(255*a),))
        d.text((160+maxw,yy-48),vt,font=mont(44,800),fill=col+(int(255*a),),anchor='rm')
def hud(name,t,dur):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    if name=='s01': depth(d,t,300); counter(d,t,dur,0,300,' t','por cada metro cuadrado',t0=0.15,t1=2.2)
    elif name=='s02': depth(d,t,300); label(d,t,'300 TONELADAS / m²',300,60,0.05,COP)
    elif name=='s03': label(d,t,'SUBMARINO NUCLEAR',300,54,0.1)
    elif name=='s05': label(d,t,'¿CÓMO BAJA… Y CÓMO SUBE?',300,48,0.1,COP)
    elif name=='s06': label(d,t,'RESPIRADEROS ABIERTOS',300,52,0.1)
    elif name=='s08': counter(d,t,dur,0,600,' t','de agua en los tanques de lastre',t0=0.2,t1=2.8)
    elif name in('s09','s10'):
        a=appear(t,0.2 if name=='s09' else 0)
        pill(d,(W//2,250),'EMPUJE  5.200 t',mont(50),fg=CY,a=a,border=CY)
        pill(d,(W//2,370),'PESO  5.200 t',mont(50),fg=COP,a=a)
        if name=='s10': shadow_text(d,(W//2,490),'Principio de Arquímedes',inter(44,600),WH,a=int(255*appear(t,0.3)))
    elif name=='s11': label(d,t,'TIMONES DE PROFUNDIDAD',300,50,0.15)
    elif name=='s13': label(d,t,'TRIMADO: AGUA PROA ↔ POPA',300,46,0.1)
    elif name=='s14':
        depth(d,t,100)
        a=appear(t,0.2); b=appear(t,dur*0.55)
        pill(d,(W//2,300),'CASCO LIGERO · SE INUNDA',mont(44),fg=WH,a=a*(1-b))
        pill(d,(W//2,300),'CASCO RESISTENTE',mont(52),fg=COP,a=b)
    elif name=='s15':
        depth(d,t,100); a=appear(t,0.15)
        pill(d,(W//2,250),'FUERA ≈ 11 atm',mont(50),fg=COP,a=a)
        pill(d,(W//2,370),'DENTRO 1 atm',mont(50),fg=CY,a=appear(t,0.5),border=CY)
    elif name=='s17': label(d,t,'ESCOTILLA Ø 60 cm',300,52,0.1)
    elif name=='s18': counter(d,t,dur,0,85,' t','≈ el peso de 60 coches',t0=0.05,t1=1.4)
    elif name=='s19': label(d,t,'EL CASCO SE ENCOGE',300,52,0.1); shadow_text(d,(W//2,400),'(deformación exagerada)',inter(36,500),WH,a=int(255*appear(t,0.3)))
    elif name=='s20': label(d,t,'ACHICAR AGUA = RECUPERAR FLOTABILIDAD',300,38,0.1)
    elif name=='s21': label(d,t,'REACTOR DE AGUA A PRESIÓN',300,48,0.1,CY)
    elif name=='s22': label(d,t,'VAPOR → TURBINAS → HIDROJET',300,46,0.1)
    elif name=='s23': label(d,t,'CONVENCIONAL: BATERÍAS',300,50,0.1)
    elif name=='s24':
        label(d,t,'ESNÓRQUEL',260,52,0.1); bars(d,t,[('Carga de baterías',ease(t/dur),(90,220,140),f"{int(100*ease(t/dur)*0.9+10)} %")],y=420,a0=0.3)
    elif name=='s25': label(d,t,'2 H₂O → 2 H₂ + O₂',300,58,0.1,CY)
    elif name=='s26':
        a=appear(t,0.1)
        pill(d,(300,300),'H₂ ×2',mont(56),fg=WH,a=a,border=CY); pill(d,(780,300),'O₂',mont(56),fg=COP,a=a)
    elif name=='s27': counter(d,t,dur,0,1,' kg','de CO₂ al día por persona',t0=0.3,t1=1.6)
    elif name=='s28': label(d,t,'DEPURADOR DE AMINAS',300,52,0.1)
    elif name=='s29': label(d,t,'AGUA DE MAR → DESTILADA',300,50,0.1,CY)
    elif name=='s30': depth(d,t,300); label(d,t,'AQUÍ NO HAY LUZ',300,52,0.6)
    elif name=='s31': label(d,t,'SÓNAR PASIVO: ESCUCHAR',300,48,0.1,CY)
    elif name in('s32','s33'):
        bars(d,t,[('Sonido en el agua',1.0,CY,'1.500 m/s'),('Sonido en el aire',343/1500,COP,'343 m/s')],y=330,a0=0.15 if name=='s32' else -1)
    elif name=='s34': label(d,t,'UN PING REVELA TU POSICIÓN',300,46,0.1,(255,120,80))
    elif name=='s35': label(d,t,'AIRE A ALTA PRESIÓN',300,52,0.1)
    elif name in('s37','s38'):
        dd=70*(1-ease((t-0.3)/(dur-0.5))) if name=='s38' else 70
        bars(d,t,[('Combustible nuclear',1.0,CY,'AÑOS'),('Víveres',dd/70,COP,f"{int(round(dd))} días")],y=330,a0=0.2 if name=='s37' else -1)
    elif name=='s39':
        a=appear(t,0.3,0.6)
        cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        shadow_text(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96,800),WH,a=int(255*a))
        shadow_text(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,a=int(255*appear(t,0.9,0.6)))
    return im
FLASH={'s04','s14','s30','s36','s39'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        fs=sorted(glob.glob(f'/root/work/sub2/frames/{name}/*.png'))
        for k in range(n):
            t=k/FPS
            p=f'/root/work/sub2/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0))
            im=im.resize((W,H),Image.LANCZOS)
            im=im.filter(ImageFilter.UnsharpMask(1.6,60,2))
            h=hud(name,t,dur); im.paste(h,(0,0),h)
            if name in FLASH and k<4:
                f=(1-k/4)**2*0.55; im=Image.blend(im,Image.new('RGB',(W,H),(255,240,225)),f)
            yield im
if __name__=='__main__':
    out=sys.argv[1]
    cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
         '-vf',"eq=contrast=1.04:saturation=1.06,colorbalance=rs=-0.03:bs=0.03:rh=0.04:bh=-0.02,vignette=PI/5,noise=alls=5:allf=t",
         '-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p',out]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for k,im in enumerate(frames()):
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait(); print('ok',k+1)
