# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/ojo/bl')
src=open('/home/user/ojo/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='o01':
        stext(d,(W//2,320),'TUS OJOS VEN EL MUNDO',mont(54),WH,appear(t,.1))
        stext(d,(W//2,430),'AL REVÉS',mont(110),COP,appear(t,1.9,.2))
    elif name=='o02': label(d,t,'¿CÓMO FUNCIONA UN OJO?',size=50,a0=.05)
    elif name=='o03':
        label(d,t,'CÓRNEA',col=COP)
        stext(d,(W//2,440),'≈ 2/3 DEL ENFOQUE',mont(56),WH,appear(t,3.3))
    elif name=='o04':
        label(d,t,'PUPILA',col=COP)
        stext(d,(W//2,440),'ES UN AGUJERO',mont(64),WH,appear(t,1.0))
    elif name=='o05':
        label(d,t,'IRIS = UN MÚSCULO',col=COP)
        pill(d,(W//2,1480),'POCA LUZ → SE ABRE',mont(46),a=appear(t,2.1)*(1-appear(t,3.3,.15)))
        pill(d,(W//2,1480),'MUCHA LUZ → SE CIERRA',mont(46),a=appear(t,3.4))
    elif name=='o06':
        label(d,t,'CRISTALINO · LENTE BLANDA',size=46,col=COP)
        pill(d,(W//2,1480),'LEJOS → FINO',mont(48),a=appear(t,2.5)*(1-appear(t,4.3,.15)))
        pill(d,(W//2,1480),'CERCA → GRUESO',mont(48),fg=(150,205,255),border=(150,205,255),a=appear(t,4.4))
    elif name=='o07': label(d,t,'RETINA',col=COP)
    elif name=='o08':
        stext(d,(W//2,320),'+100 MILLONES',mont(96),COP,appear(t,.1))
        stext(d,(W//2,430),'LUZ → ELECTRICIDAD',mont(50),WH,appear(t,1.2))
    elif name=='o09':
        label(d,t,'BASTONES',col=COP)
        stext(d,(W//2,440),'POCA LUZ · BLANCO Y NEGRO',mont(46),WH,appear(t,.9))
    elif name=='o10':
        label(d,t,'CONOS · COLOR',col=COP)
        for k,(txt,col,t0) in enumerate((('ROJO',(255,90,80),1.4),('VERDE',(110,230,120),2.2),('AZUL',(110,160,255),2.9))):
            stext(d,(W//2+(k-1)*300,460),txt,mont(64),col,appear(t,t0,.15))
    elif name=='o11':
        label(d,t,'COMO UNA CÁMARA ANTIGUA',size=46)
        stext(d,(W//2,1450),'LA IMAGEN LLEGA DEL REVÉS',mont(52),RED,appear(t,2.9,.15))
    elif name=='o12': label(d,t,'TU CEREBRO LE DA LA VUELTA',size=46,col=COP)
    elif name=='o13':
        label(d,t,'PUNTO CIEGO',col=RED,border=RED)
        stext(d,(W//2,440),'AQUÍ NO HAY CÉLULAS',mont(48),WH,appear(t,1.2))
    elif name=='o14':
        label(d,t,'TU CEREBRO LO RELLENA',size=48,col=COP)
        a=appear(t,.3); fill=appear(t,1.9,.4); cx,cy=W//2,1430
        for i in range(-3,4):
            for j in range(-2,3):
                x,y=cx+i*70,cy+j*70; hole=(i*i+j*j)<=2
                aa=a*(fill if hole else 1)
                if aa>0: d.ellipse([x-14,y-14,x+14,y+14],fill=((COP if hole else WH)+(int(255*aa),)))
        if a>0 and fill<1: d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=RED+(int(200*a*(1-fill)),),width=5)
    elif name=='o15':
        stext(d,(W//2,330),'1896',mont(150),COP,appear(t,.1))
        stext(d,(W//2,470),'GAFAS QUE GIRAN EL MUNDO',mont(48),WH,appear(t,2.7))
    elif name=='o16':
        pill(d,(W//2,330),'DÍA 1: TODO BOCA ABAJO',mont(48),a=appear(t,.1)*(1-appear(t,1.4,.2)))
        pill(d,(W//2,330),'DÍAS DESPUÉS: SE ADAPTA',mont(48),fg=COP,a=appear(t,3.7))
    elif name=='o17':
        a=appear(t,.6,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.6,.6))
    return im
FLASH={'o03','o08','o11','o13','o15','o17'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/ojo/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='o05':
                from PIL import ImageEnhance
                w=ease((t-2.1)/.5)*(1-ease((t-3.35)/.25))
                if w>0: im=ImageEnhance.Brightness(im).enhance(1+1.3*w)
            if name=='o17': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
