# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/nar/bl')
src=open('/home/user/nar/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='n01':
        stext(d,(W//2,330),'NARIZ SECA',mont(84),WH,appear(t,.05))
        stext(d,(W//2,450),'≠ ENFERMO',mont(84),RED,appear(t,.9))
    elif name=='n02':
        stext(d,(W//2,330),'NARIZ HÚMEDA',mont(80),WH,appear(t,.05))
        stext(d,(W//2,450),'≠ SANO',mont(84),RED,appear(t,.8))
    elif name=='n03':
        label(d,t,'UNA FINA CAPA DE MOCO',size=48,col=BLU,border=BLU)
        pill(d,(W//2,1480),'+ LAMETONES, UNA Y OTRA VEZ',mont(42),a=appear(t,2.3))
    elif name=='n04':
        stext(d,(W//2,320),'ATRAPA EL OLOR',mont(70),WH,appear(t,.05))
        stext(d,(W//2,420),'COMO UNA ESPONJA',mont(56),COP,appear(t,1.9))
        if t>3.0:
            stext(d,(W//2,1440),'MILES DE VECES',mont(84),COP,appear(t,3.05,.2))
            stext(d,(W//2,1540),'MEJOR QUE TÚ',mont(60),WH,appear(t,3.3))
    elif name=='n05':
        stext(d,(W//2,300),'2020',mont(96),COP,appear(t,.05))
        pill(d,(W//2,420),'SUECIA · HUNGRÍA',mont(40),a=appear(t,.6))
        pill(d,(W//2,1440),'LA PUNTA FRÍA DETECTA EL CALOR',mont(38),fg=BLU,border=BLU,a=appear(t,2.5))
        if t>6.25:
            stext(d,(W//2,1580),'A 1,5 METROS · SIN VERLO',mont(50),ORG,appear(t,6.3))
    elif name=='n06':
        stext(d,(W//2,320),'¿Y SI ESTÁ SECA?',mont(68),WH,appear(t,.05))
        for k,(tx,t0) in enumerate((('AL DESPERTARSE',.6),('CON LA CALEFACCIÓN',1.6),('AL SOL',2.6))):
            pill(d,(W//2,1340+k*120),tx,mont(42),a=appear(t,t0))
        if t>2.9: stext(d,(W//2,440),'ES NORMAL ✓',mont(64),GRN,appear(t,2.95))
    elif name=='n07':
        label(d,t,'¿FIEBRE? SOLO EL TERMÓMETRO',size=42)
        if t>3.1:
            pill(d,(W//2,1480),'NORMAL: 38 – 39 °C',mont(56),fg=GRN,border=GRN,a=appear(t,3.2))
    elif name=='n08':
        stext(d,(W//2,320),'AL VETERINARIO SI VES:',mont(54),WH,appear(t,.05))
        items=(('COSTRAS',.3),('GRIETAS',1.2),('SANGRE',2.75),('MOCOS ESPESOS',3.4))
        for k,(tx,t0) in enumerate(items):
            a=appear(t,t0)
            if a<=0: continue
            y=1300+k*110
            d.ellipse([250,y-30,310,y+30],fill=RED+(int(230*a),))
            d.text((280,y),'!',font=mont(44),fill=WH+(int(255*a),),anchor='mm')
            stext(d,(340,y),tx,mont(52),WH,a,anchor='lm')
    elif name=='n09':
        if t<2.7:
            a=appear(t,.1)*(1-appear(t,2.4,.25))
            stext(d,(W//2,330),'¿TE DESPIERTA',mont(70),WH,a)
            stext(d,(W//2,440),'CON LA NARIZ FRÍA?',mont(64),BLU,a)
            pill(d,(W//2,1500),'CUÉNTANOSLO 👇'.replace(' 👇',''),mont(48),a=a)
        else:
            a=appear(t,2.75,.6); cx,cy=W//2,760
            d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
            d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
            stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
            stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,4.0,.6))
    return im
FLASH={'n01','n03','n05','n06','n08'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/nar/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='n09' and t>2.7: im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45*ease((t-2.7)/.5))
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
