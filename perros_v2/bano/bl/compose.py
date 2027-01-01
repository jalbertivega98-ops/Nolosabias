# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/ban/bl')
src=open('/home/user/ban/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='b01':
        stext(d,(W//2,330),'¿TE SIGUE AL BAÑO?',mont(70),WH,appear(t,.05))
        stext(d,(W//2,440),'NO ES QUE SEA PESADO',mont(50),COP,appear(t,1.4))
    elif name=='b02':
        stext(d,(W//2,330),'ERES SU',mont(70),WH,appear(t,.05))
        stext(d,(W//2,440),'BASE SEGURA',mont(84),COP,appear(t,.35))
    elif name=='b03':
        stext(d,(W//2,300),'1998',mont(96),COP,appear(t,.05))
        pill(d,(W//2,420),'HUNGRÍA',mont(42),a=appear(t,.6))
        pill(d,(W//2,1480),'UNA PRUEBA PENSADA PARA BEBÉS',mont(38),a=appear(t,1.4))
    elif name=='b04':
        a1=appear(t,.2)*(1-appear(t,1.6,.2))
        pill(d,(W//2,330),'EL DUEÑO SALE',mont(50),a=a1)
        pill(d,(W//2,330),'ENTRA UN DESCONOCIDO',mont(46),fg=ORG,border=ORG,a=appear(t,1.9))
    elif name=='b05':
        stext(d,(W//2,320),'COMO NIÑOS PEQUEÑOS',mont(60),WH,appear(t,.05))
        pill(d,(W//2,1440),'BUSCABAN A SU DUEÑO',mont(44),a=appear(t,2.45)*(1-appear(t,3.5,.2)))
        pill(d,(W//2,1440),'Y JUGABAN MÁS CUANDO ESTABA',mont(40),fg=GRN,border=GRN,a=appear(t,3.6))
    elif name=='b06':
        stext(d,(W//2,320),'DE TI VIENE LO BUENO',mont(60),WH,appear(t,.05))
        for k,(tx,t0) in enumerate((('COMIDA',.9),('PASEOS',1.7),('CARICIAS',2.5))):
            pill(d,(W//2,1340+k*120),tx,mont(46),a=appear(t,t0))
        if t>3.0: stext(d,(W//2,440),'SEGUIRTE LE COMPENSA',mont(52),COP,appear(t,3.0))
    elif name=='b07':
        stext(d,(W//2,320),'ALGUNAS RAZAS',mont(64),WH,appear(t,.05))
        stext(d,(W//2,420),'LO HACEN MÁS',mont(64),COP,appear(t,.5))
        pill(d,(W//2,1400),'PASTOREO',mont(48),a=appear(t,2.2))
        pill(d,(W//2,1520),'COMPAÑÍA',mont(48),a=appear(t,3.2))
        if t>4.6: stext(d,(W//2,1660),'PEGADAS A LAS PERSONAS',mont(44),WH,appear(t,4.7))
    elif name=='b08':
        stext(d,(W//2,320),'LO QUE NO ES NORMAL',mont(58),RED,appear(t,.05))
        items=(('LLORA',.6),('DESTROZA COSAS',1.7),('SE HACE PIS',3.0))
        for k,(tx,t0) in enumerate(items):
            a=appear(t,t0)*(1-appear(t,4.2,.25))
            if a<=0: continue
            y=1320+k*110
            d.ellipse([250,y-30,310,y+30],fill=RED+(int(230*a),)); d.text((280,y),'!',font=mont(44),fill=WH+(int(255*a),),anchor='mm')
            stext(d,(340,y),tx,mont(52),WH,a,anchor='lm')
        if t>4.25:
            pill(d,(W//2,1400),'ANSIEDAD POR SEPARACIÓN',mont(44),fg=ORG,border=ORG,a=appear(t,4.3))
            stext(d,(W//2,1540),'TIENE TRATAMIENTO ✓',mont(54),GRN,appear(t,6.3))
    elif name=='b09':
        if t<2.6:
            a=appear(t,.1)*(1-appear(t,2.35,.25))
            stext(d,(W//2,330),'¿TE DEJA IR',mont(72),WH,a)
            stext(d,(W//2,440),'SOLO AL BAÑO?',mont(72),COP,a)
            pill(d,(W//2,1500),'CUÉNTANOSLO',mont(48),a=a)
        else:
            a=appear(t,2.65,.6); cx,cy=W//2,760
            d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
            d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
            stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
            stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,3.9,.6))
    return im
FLASH={'b01','b03','b06','b07','b08'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/ban/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='b09' and t>2.6: im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45*ease((t-2.6)/.5))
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
