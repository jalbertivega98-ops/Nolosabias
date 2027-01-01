# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/wif/bl')
src=open('/home/user/wif/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    MAG=(255,110,220)
    if name=='w01':
        stext(d,(W//2,320),'AHORA MISMO TE ATRAVIESAN',mont(50),WH,appear(t,.1))
        stext(d,(W//2,430),'VÍDEOS · FOTOS · MENSAJES',mont(54),BLU,appear(t,.8))
        pill(d,(W//2,1480),'Y NO LOS VES',mont(50),a=appear(t,3.4))
    elif name=='w02':
        stext(d,(W//2,320),'NO VIAJA POR CABLES',mont(62),WH,appear(t,.1))
        stext(d,(W//2,430),'VIAJA POR EL AIRE',mont(62),BLU,appear(t,1.8))
        pill(d,(W//2,1480),'ONDAS INVISIBLES, COMO LA LUZ',mont(40),a=appear(t,2.6))
    elif name=='w03':
        label(d,t,'LA ANTENA MUEVE ELECTRONES',size=44,col=BLU,border=BLU)
        if t>2.8:
            stext(d,(W//2,1400),'2.400.000.000',mont(104),COP,appear(t,2.9,.2))
            stext(d,(W//2,1510),'VECES POR SEGUNDO',mont(48),WH,appear(t,3.1))
            pill(d,(W//2,1640),'2,4 GHz',mont(46),fg=BLU,border=BLU,a=appear(t,3.4))
    elif name=='w04':
        label(d,t,'UNA ONDA DE ≈ 12 cm',size=48,col=BLU,border=BLU)
        pill(d,(W//2,1480),'QUE ATRAVIESA LAS PAREDES',mont(42),a=appear(t,2.0))
    elif name=='w05':
        stext(d,(W//2,320),'¿CÓMO LLEVA UN VÍDEO?',mont(60),WH,appear(t,.05))
        a=appear(t,1.2); x0,y0,w,h=130,1300,820,300
        d.rounded_rectangle([x0-30,y0-70,x0+w+30,y0+h+40],radius=22,fill=(8,12,20,int(200*a)),outline=COP+(int(255*a),),width=3)
        mode='FUERZA' if t<3.3 else ('MOMENTO' if t<5.1 else 'CÓDIGOS')
        d.text((x0,y0-36),'ONDA · '+mode,font=mont(32),fill=WH+(int(255*a),),anchor='lm')
        yc=y0+h/2; pts=[]
        for i in range(w):
            u=i/w*6*2*math.pi + t*9
            seg=int((i/w)*6)
            amp=1.
            phs=0.
            if t>1.9: amp=[1.,.45,1.,.7,.3,.9][seg]
            if t>3.3: phs=[0,math.pi,math.pi/2,0,-math.pi/2,math.pi][seg]
            pts.append((x0+i, yc-h*.42*amp*math.sin(u+phs)))
        d.line(pts,fill=BLU+(int(255*a),),width=5)
        if t>5.0:
            codes=['0100','1110','0011','1001','0110','1101']
            for k,cde in enumerate(codes):
                aa=appear(t,5.1+k*.25)
                d.text((x0+w*(k+.5)/6,y0+h+5),cde,font=mont(30),fill=COP+(int(255*aa),),anchor='mm')
        pill(d,(W//2,440),'CADA CAMBIO = UN CÓDIGO',mont(44),a=appear(t,5.1))
    elif name=='w06':
        label(d,t,'16 ESTADOS = 4 BITS CADA UNO',size=42,col=BLU,border=BLU)
        pill(d,(W//2,1520),'CIENTOS DE MILLONES DE BITS/s',mont(40),a=appear(t,.2))
    elif name=='w07':
        stext(d,(W//2,320),'CIENTOS DE FRECUENCIAS',mont(58),WH,appear(t,.1))
        stext(d,(W//2,420),'A LA VEZ',mont(70),COP,appear(t,.4))
        pill(d,(W//2,1480),'COMO CARRILES DE UNA AUTOPISTA',mont(38),a=appear(t,3.55))
    elif name=='w08':
        label(d,t,'TU MÓVIL DESCIFRA CADA CAMBIO',size=40)
        pill(d,(W//2,1480),'Y RECONSTRUYE EL VÍDEO',mont(44),fg=GRN if False else (120,230,150),border=(120,230,150),a=appear(t,1.6))
    elif name=='w09':
        stext(d,(W//2,320),'¿Y EN LA OTRA PUNTA',mont(58),WH,appear(t,.05))
        stext(d,(W//2,420),'DE LA CASA?',mont(58),WH,appear(t,.3))
        pill(d,(W//2,1440),'PAREDES, AGUA Y METAL SE COMEN LA ONDA',mont(32),a=appear(t,2.1))
        a=appear(t,4.8)
        d.ellipse([200,1560,236,1596],fill=BLU+(int(255*a),)); d.text((256,1578),'2,4 GHz: LLEGA MÁS LEJOS',font=mont(34),fill=WH+(int(255*a),),anchor='lm')
        d.ellipse([200,1630,236,1666],fill=MAG+(int(255*a),)); d.text((256,1648),'5 GHz: MÁS RÁPIDA, SE RINDE ANTES',font=mont(34),fill=WH+(int(255*a),),anchor='lm')
    elif name=='w10':
        stext(d,(W//2,320),'EL MICROONDAS USA',mont(56),WH,appear(t,.05))
        stext(d,(W//2,420),'CASI LA MISMA FRECUENCIA',mont(52),ORG,appear(t,.4))
        a=appear(t,1.0)*(1-appear(t,5.4,.2))
        pill(d,(W//2,1440),'WIFI  2,40 – 2,48 GHz',mont(42),fg=BLU,border=BLU,a=a)
        pill(d,(W//2,1560),'MICROONDAS  ≈ 2,45 GHz',mont(42),fg=ORG,border=ORG,a=a)
        k=t-5.55
        if k>0:
            aa=ease(k/.12); sc=1+.2*(1-ease(k/.15))
            stext(d,(W//2,1500),'¡SE CORTA EL VÍDEO!',mont(int(76*sc)),RED,aa)
    elif name=='w11':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'w01','w03','w05','w06','w09','w10','w11'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/wif/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='w11': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
