# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/tac/bl')
src=open('/home/user/tac/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    BLU=(130,200,255)
    if name=='t01':
        stext(d,(W//2,320),'TU DEDO',mont(64),WH,appear(t,.05))
        stext(d,(W//2,440),'NO TOCA NADA',mont(100),COP,appear(t,.6,.2))
    elif name=='t02':
        pill(d,(W//2,330),'NO NOTA LA PRESIÓN',mont(50),a=appear(t,.1)*(1-appear(t,2.3,.15)))
        pill(d,(W//2,330),'CON LA UÑA… NADA',mont(50),fg=RED,border=RED,a=appear(t,2.5))
    elif name=='t03':
        stext(d,(W//2,320),'NOTA TU',mont(56),WH,appear(t,.1))
        stext(d,(W//2,430),'ELECTRICIDAD',mont(100),BLU,appear(t,1.0,.2))
    elif name=='t04':
        label(d,t,'REJILLA INVISIBLE',col=COP)
        stext(d,(W//2,440),'ÓXIDO TRANSPARENTE',mont(50),WH,appear(t,2.2))
        pill(d,(W//2,1480),'1.000 VECES MÁS FINA QUE UN PELO',mont(40),a=appear(t,4.4))
    elif name=='t05':
        pill(d,(W//2,330),'FILAS → EMITEN',mont(48),fg=COP,a=appear(t,.1))
        pill(d,(W//2,450),'COLUMNAS → RECOGEN',mont(48),fg=BLU,border=BLU,a=appear(t,1.3))
        stext(d,(W//2,1480),'CADA CRUCE = UN CONDENSADOR',mont(48),WH,appear(t,3.3))
    elif name=='t06':
        label(d,t,'TU CUERPO = AGUA SALADA',size=46,col=BLU,border=BLU)
        stext(d,(W//2,440),'CONDUCE',mont(64),WH,appear(t,1.8))
        pill(d,(W//2,1480),'LA SEÑAL CAE',mont(52),fg=RED,border=RED,a=appear(t,4.6))
    elif name=='t07':
        stext(d,(W//2,320),'0,000000000001 F',mont(78),COP,appear(t,.1))
        stext(d,(W//2,430),'UNA BILLONÉSIMA DE FARADIO',mont(44),WH,appear(t,.7))
    elif name=='t08':
        label(d,t,'+100 VECES POR SEGUNDO',size=46,col=COP)
        pill(d,(W//2,1480),'AHÍ ESTÁ TU DEDO',mont(54),fg=RED,border=RED,a=appear(t,3.5))
    elif name=='t09':
        label(d,t,'VARIOS DEDOS A LA VEZ',size=46)
        stext(d,(W//2,1480),'ZOOM CON DOS',mont(64),COP,appear(t,3.2))
    elif name=='t10':
        label(d,t,'GUANTES = AISLANTE',col=RED,border=RED)
        stext(d,(W//2,440),'NO LLEGA TU CAMPO',mont(48),WH,appear(t,1.6))
    elif name=='t11':
        label(d,t,'GOTAS DE AGUA',col=BLU,border=BLU)
        stext(d,(W//2,440),'TOQUES FANTASMA',mont(56),RED,appear(t,1.0))
    elif name=='t12':
        pill(d,(W//2,330),'CONDUCTOR + HÚMEDO = FUNCIONA',mont(42),a=appear(t,.1)*(1-appear(t,3.5,.2)))
        pill(d,(W//2,330),'COREA DEL SUR · INVIERNO',mont(46),fg=BLU,border=BLU,a=appear(t,3.8))
        stext(d,(W//2,450),'SALCHICHAS',mont(90),COP,appear(t,5.4,.2))
    elif name=='t13':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'t01','t03','t04','t08','t12','t13'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/tac/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='t13': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
