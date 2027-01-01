# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/nie/bl')
src=open('/home/user/nie/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='n01':
        stext(d,(W//2,320),'¿POR QUÉ CADA COPO',mont(60),WH,appear(t,.05))
        stext(d,(W//2,430),'ES DISTINTO?',mont(96),BLU,appear(t,.6,.2))
    elif name=='n02':
        label(d,t,'DENTRO DE UNA NUBE',col=BLU,border=BLU)
        stext(d,(W//2,450),'≈ −15 °C',mont(90),WH,appear(t,1.2))
        pill(d,(W//2,1480),'UNA MOTA DE POLVO',mont(48),fg=COP,a=appear(t,3.3))
    elif name=='n03':
        label(d,t,'VAPOR → HIELO',col=BLU,border=BLU)
        stext(d,(W//2,450),'SIN PASAR POR LÍQUIDO',mont(48),WH,appear(t,1.2))
    elif name=='n04':
        stext(d,(W//2,320),'¿POR QUÉ SEIS BRAZOS?',mont(60),WH,appear(t,.05))
        pill(d,(W//2,1480),'EL AGUA SE CONGELA EN HEXÁGONOS',mont(40),fg=BLU,border=BLU,a=appear(t,2.3))
    elif name=='n05':
        label(d,t,'LA FORMA DEPENDE DEL FRÍO',size=44)
        for k,(txt,t0,y) in enumerate((('−2 °C · PLACAS',1.7,560),('−5 °C · AGUJAS',3.3,1020),('−15 °C · ESTRELLAS',4.8,1500))):
            pill(d,(W//2,y),txt,mont(44),fg=BLU if k<2 else COP,border=BLU if k<2 else COP,a=appear(t,t0))
    elif name=='n06':
        label(d,t,'CASI 1 HORA CAYENDO',col=BLU,border=BLU)
        stext(d,(W//2,450),'UN VIAJE ÚNICO',mont(64),COP,appear(t,3.6))
    elif name=='n07':
        stext(d,(W//2,320),'¿SEIS BRAZOS IGUALES?',mont(58),WH,appear(t,.05))
        pill(d,(W//2,1480),'CRECEN A LA VEZ, EN EL MISMO AIRE',mont(38),fg=BLU,border=BLU,a=appear(t,2.2))
    elif name=='n08':
        stext(d,(W//2,320),'HIELO TRANSPARENTE…',mont(58),WH,appear(t,.05)*(1-appear(t,2.6,.2)))
        stext(d,(W//2,430),'¿NIEVE BLANCA?',mont(80),BLU,appear(t,1.2)*(1-appear(t,2.6,.2)))
        stext(d,(W//2,320),'LA LUZ REBOTA',mont(64),WH,appear(t,2.8))
        stext(d,(W//2,440),'TODOS LOS COLORES = BLANCO',mont(44),COP,appear(t,5.4))
    elif name=='n09':
        stext(d,(W//2,320),'HASTA UN 90 %',mont(96),COP,appear(t,.05))
        stext(d,(W//2,440),'ES AIRE',mont(64),WH,appear(t,.5))
        pill(d,(W//2,1480),'POR ESO AÍSLA DEL FRÍO',mont(44),fg=BLU,border=BLU,a=appear(t,4.0))
    elif name=='n10':
        label(d,t,'EL AIRE SE TRAGA EL SONIDO',size=44,col=BLU,border=BLU)
    elif name=='n11':
        stext(d,(W//2,320),'SI CRUJE AL PISARLA…',mont(56),WH,appear(t,.05))
        stext(d,(W//2,450),'< −10 °C',mont(110),BLU,appear(t,1.6,.2))
    elif name=='n12':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'n01','n04','n08','n10','n12'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/nie/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='n12': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
