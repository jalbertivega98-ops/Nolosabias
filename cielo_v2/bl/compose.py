# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/cie/bl')
src=open('/home/user/cie/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='c01':
        stext(d,(W//2,330),'¿POR QUÉ EL CIELO',mont(66),WH,appear(t,.05))
        stext(d,(W//2,450),'ES AZUL?',mont(120),BLU,appear(t,.4,.2))
    elif name=='c02':
        stext(d,(W//2,320),'LUZ BLANCA',mont(80),WH,appear(t,.1))
        stext(d,(W//2,430),'= TODOS LOS COLORES',mont(54),COP,appear(t,1.0))
    elif name=='c03':
        label(d,t,'MOLÉCULAS DEL AIRE',col=BLU,border=BLU)
        stext(d,(W//2,1440),'EL AZUL REBOTA',mont(64),BLU,appear(t,1.8))
        stext(d,(W//2,1560),'× 5 MÁS QUE EL ROJO',mont(58),WH,appear(t,4.1))
    elif name=='c04':
        label(d,t,'TE LLEGA AZUL DE TODAS PARTES',size=42,col=BLU,border=BLU)
    elif name=='c05':
        stext(d,(W//2,320),'¿Y POR QUÉ NO VIOLETA?',mont(56),WH,appear(t,.05))
        pill(d,(W//2,440),'EL SOL EMITE MENOS VIOLETA',mont(42),fg=(200,150,255),border=(200,150,255),a=appear(t,3.1)*(1-appear(t,5.0,.2)))
        pill(d,(W//2,440),'TUS OJOS VEN MEJOR EL AZUL',mont(42),fg=BLU,border=BLU,a=appear(t,5.1))
    elif name=='c06':
        stext(d,(W//2,320),'¿Y EL ATARDECER?',mont(64),WH,appear(t,.05))
        stext(d,(W//2,440),'HASTA × 40 MÁS AIRE',mont(60),ORG,appear(t,1.2))
        pill(d,(W//2,1480),'SE PIERDE EL AZUL',mont(48),fg=ORG,border=ORG,a=appear(t,4.8))
    elif name=='c07':
        stext(d,(W//2,320),'¿Y LAS NUBES?',mont(70),WH,appear(t,.05))
        pill(d,(W//2,440),'GOTAS MILES DE VECES MÁS GRANDES',mont(38),a=appear(t,2.1)*(1-appear(t,7.3,.2)))
        pill(d,(W//2,440),'TODOS LOS COLORES = BLANCO',mont(42),a=appear(t,7.4)*(1-appear(t,9.0,.2)))
        pill(d,(W//2,440),'MUY GRUESAS → GRISES',mont(46),fg=(170,175,185),border=(170,175,185),a=appear(t,9.1))
    elif name=='c08':
        stext(d,(W//2,320),'¿Y EN MARTE?',mont(76),ORG,appear(t,.05))
        pill(d,(W//2,440),'CIELO COLOR CARAMELO',mont(46),fg=ORG,border=ORG,a=appear(t,1.0)*(1-appear(t,4.6,.2)))
        pill(d,(W//2,440),'ATARDECERES AZULES',mont(50),fg=BLU,border=BLU,a=appear(t,4.8))
    elif name=='c09':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'c01','c02','c05','c06','c08','c09'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/cie/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='c09': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
