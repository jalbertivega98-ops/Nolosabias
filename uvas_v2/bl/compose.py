# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/uv/bl')
src=open('/home/user/uv/bl/shots.py').read(); i=src.index('SHOTS=['); j=src.index(')]',i)+2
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
    if name=='u01':
        a=appear(t,.1); f=mont(62)
        stext(d,(W//2,330),'TRADICIÓN MILENARIA',f,WH,a)
        s=ease((t-.75)/.3)
        if s>0:
            bb=d.textbbox((W//2,330),'TRADICIÓN MILENARIA',font=f,anchor='mm')
            d.line([bb[0]-10,330,bb[0]-10+(bb[2]-bb[0]+20)*s,330],fill=RED+(255,),width=9)
    elif name=='u03':
        stext(d,(W//2,300),'EMPEZARON COMO',mont(50),WH,appear(t,.1))
        a=appear(t,.9,.15)
        if a>0:
            f=mont(86); bb=d.textbbox((W//2,410),'UNA BURLA',font=f,anchor='mm')
            d.rounded_rectangle([bb[0]-24,bb[1]-16,bb[2]+24,bb[3]+16],radius=10,outline=RED+(int(255*a),),width=7)
            d.text((W//2,410),'UNA BURLA',font=f,fill=RED+(int(255*a),),anchor='mm')
    elif name=='u04': label(d,t,'FINALES DEL SIGLO XIX')
    elif name=='u05': label(d,t,'LA BURGUESÍA COPIA A FRANCIA',size=44)
    elif name=='u06': label(d,t,'UVAS Y CHAMPÁN EN NOCHEVIEJA',size=44)
    elif name=='u07': label(d,t,'1882 · PUERTA DEL SOL',col=COP)
    elif name=='u08': label(d,t,'«PARA REÍRSE DE ELLOS»',a0=.3)
    elif name=='u09': stext(d,(W//2,360),'1909',mont(150),COP,appear(t,.1))
    elif name=='u10': label(d,t,'ALICANTE · COSECHA ENORME',size=46)
    elif name=='u11': label(d,t,'«UVAS DE LA SUERTE»',col=GRN,border=GRN)
    elif name=='u12': label(d,t,'AHORA, LA FÍSICA',col=COP)
    elif name=='u13':
        a=appear(t,.05); v=int(round(36*ease((t-.1)/(dur*.8))))
        stext(d,(W//2,340),f'12 campanadas',mont(54),WH,a)
        stext(d,(W//2,460),f'≈ {v} s',mont(130),COP,a)
    elif name=='u14':
        stext(d,(W//2,330),'3 SEGUNDOS POR UVA',mont(58),COP,appear(t,.1))
        stext(d,(W//2,420),'Y MASTICARLA BIEN LLEVA MÁS',mont(40),WH,appear(t,dur*.55))
    elif name=='u15':
        label(d,t,'PEQUEÑAS Y SIN PEPITAS',size=48,col=GRN,border=GRN)
        a=appear(t,.6)
        stext(d,(W//2-230,1110),'CON PEPITAS',mont(38),WH,a); stext(d,(W//2+230,1110),'SIN PEPITAS',mont(38),GRN,a)
    elif name=='u16': label(d,t,'A LOS NIÑOS, CORTADAS',col=GRN,border=GRN)
    elif name=='u17':
        a=appear(t,.2)
        stext(d,(W//2,320),'TRÁQUEA DE UN NIÑO',mont(54),(255,154,138),a)
        stext(d,(W//2,410),'≈ UNA UVA ENTERA',mont(54),GRN,appear(t,1.0))
    elif name=='u18': label(d,t,'¿NO TE DA TIEMPO?',a0=.2)
    elif name=='u19':
        pill(d,(W//2,300),'SUERTE: NO DEMOSTRADA',mont(48),fg=WH,a=appear(t,.2))
        pill(d,(W//2,430),'ATRAGANTAMIENTO: SÍ',mont(54),fg=RED,a=appear(t,dur*.7,.15),border=RED)
    elif name=='u20': label(d,t,'¿LLEGAS A LA ÚLTIMA UVA?',size=48,col=COP)
    elif name=='u21':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,.9,.6))
    return im
FLASH={'u04','u07','u09','u12','u15','u19','u21'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/uv/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='u21': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
