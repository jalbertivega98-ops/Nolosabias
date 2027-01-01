# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/mag/bl')
src=open('/home/user/mag/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    GRN=(120,230,150)
    if name=='m01':
        stext(d,(W//2,330),'MÁS DE',mont(56),WH,appear(t,.05))
        stext(d,(W//2,450),'400 km/h',mont(130),COP,appear(t,.25,.2))
    elif name=='m02':
        stext(d,(W//2,330),'NI UNA RUEDA',mont(84),WH,appear(t,.1))
        pill(d,(W//2,1470),'NO TOCA LA VÍA',mont(46),a=appear(t,.5))
    elif name=='m03':
        stext(d,(W//2,320),'¿CÓMO FLOTA?',mont(74),WH,appear(t,.05))
        stext(d,(W//2,430),'CON IMANES',mont(60),COP,appear(t,.8))
        pill(d,(W//2,1480),'IGUALES SE REPELEN',mont(44),fg=RED,border=RED,a=appear(t,1.85)*(1-appear(t,3.1,.2)))
        pill(d,(W//2,1480),'OPUESTOS SE ATRAEN',mont(44),fg=BLU,border=BLU,a=appear(t,3.2))
    elif name=='m04':
        label(d,t,'EL TREN ABRAZA LA VÍA',size=46)
        pill(d,(W//2,1480),'LOS ELECTROIMANES TIRAN HACIA EL RAÍL',mont(34),fg=BLU,border=BLU,a=appear(t,2.6))
    elif name=='m05':
        label(d,t,'SI SE ACERCAN DEMASIADO…',size=44)
        k=t-1.55
        if k>0:
            a=ease(k/.12)*(1-ease((k-1.0)/.3)); sc=1+.25*(1-ease(k/.15))
            stext(d,(W//2,1450),'¡CLAC!',mont(int(150*sc)),RED,a)
    elif name=='m06':
        label(d,t,'SENSORES: MILES DE VECES POR SEGUNDO',size=36,col=GRN,border=GRN)
        # gráfica del hueco amortiguada
        a=appear(t,.6); x0,y0,w,h=160,1380,760,260
        d.rounded_rectangle([x0-30,y0-60,x0+w+30,y0+h+40],radius=22,fill=(8,12,20,int(190*a)),outline=COP+(int(255*a),),width=3)
        d.text((x0,y0-30),'HUECO',font=mont(30),fill=WH+(int(255*a),),anchor='lm')
        yc=y0+h*.55
        d.line([(x0,yc),(x0+w,yc)],fill=(120,120,130,int(160*a)),width=2)
        pts=[]
        tt=max(0,t-.6)
        for i in range(0,int(w*min(1,tt/5.))):
            s_=i/w*5.
            pts.append((x0+i, yc-h*.42*math.exp(-s_*.7)*math.sin(s_*7.)))
        if len(pts)>1: d.line(pts,fill=GRN+(int(255*a),),width=6)
        stext(d,(x0+w-10,yc-34),'1 cm',mont(40),GRN,appear(t,4.0),anchor='rm')
    elif name=='m07':
        stext(d,(W//2,320),'¿Y SIN RUEDAS?',mont(70),WH,appear(t,.05))
        pill(d,(W//2,440),'LA VÍA ESTÁ LLENA DE BOBINAS',mont(40),a=appear(t,1.9))
    elif name=='m08':
        label(d,t,'LOS POLOS CORREN POR LA VÍA',size=42)
        pill(d,(W//2,1480),'TIRAN DELANTE · EMPUJAN DETRÁS',mont(40),fg=ORG,border=ORG,a=appear(t,4.9))
    elif name=='m09':
        stext(d,(W//2,320),'UN MOTOR ELÉCTRICO',mont(60),WH,appear(t,.05))
        stext(d,(W//2,430),'DESENROLLADO',mont(78),COP,appear(t,1.1))
    elif name=='m10':
        stext(d,(W//2,320),'SU ENEMIGO:',mont(60),WH,appear(t,.1))
        stext(d,(W//2,430),'EL AIRE',mont(100),BLU,appear(t,.5))
        pill(d,(W//2,1480),'POR ESO EL MORRO TAN LARGO',mont(40),a=appear(t,2.7))
    elif name=='m11':
        stext(d,(W//2,320),'JAPÓN · 2015',mont(56),WH,appear(t,.05))
        v=int(603*ease((t-2.0)/2.6)) if t>2.0 else 0
        stext(d,(W//2,450),f'{v} km/h',mont(120),COP,appear(t,1.9,.2))
    elif name=='m12':
        stext(d,(W//2,320),'MÁS RÁPIDO QUE',mont(56),WH,appear(t,.05))
        stext(d,(W//2,420),'UN AVIÓN AL DESPEGAR',mont(54),BLU,appear(t,.3))
        a=appear(t,.6); x0,y0=190,1420; mw=700
        for k,(lab,val,col) in enumerate((('MAGLEV',603,COP),('AVIÓN ≈',280,BLU))):
            y=y0+k*120; ww=int(mw*val/603*ease((t-.6-k*.2)/.8))
            d.rounded_rectangle([x0,y,x0+max(8,ww),y+70],radius=14,fill=col+(int(235*a),))
            d.text((x0+12,y+35),lab,font=mont(34),fill=(10,12,18,int(255*a)),anchor='lm')
            d.text((x0+max(8,ww)+16,y+35),f'{val} km/h',font=mont(38),fill=WH+(int(255*a),),anchor='lm')
    elif name=='m13':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'m01','m02','m03','m07','m09','m11','m13'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/mag/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='m13': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
