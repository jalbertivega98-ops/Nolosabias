# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/rel/bl')
src=open('/home/user/rel/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    if name=='r01':
        stext(d,(W//2,320),'DENTRO DE ESTE RELOJ',mont(56),WH,appear(t,.05))
        stext(d,(W//2,430),'UN TROZO DE CRISTAL',mont(70),COP,appear(t,1.0,.2))
    elif name=='r02':
        v=int(32768*ease((t-.1)/3.2))
        stext(d,(W//2,330),f'{v:,}'.replace(',','.'),mont(130),COP,appear(t,.05))
        stext(d,(W//2,460),'VECES CADA SEGUNDO',mont(50),WH,appear(t,.4))
    elif name=='r03':
        stext(d,(W//2,320),'¿POR QUÉ?',mont(100),WH,appear(t,.05))
        stext(d,(W//2,440),'EL CUARZO TIENE UN TRUCO',mont(48),COP,appear(t,.9))
    elif name=='r04':
        label(d,t,'PRESIÓN → ELECTRICIDAD',size=48,col=COP)
    elif name=='r05':
        label(d,t,'ELECTRICIDAD → SE DOBLA',size=48,col=BLU,border=BLU)
    elif name=='r06':
        label(d,t,'DIAPASÓN DE CUARZO',col=COP)
    elif name=='r07':
        pill(d,(W//2,330),'EMPUJONES ELÉCTRICOS',mont(48),fg=BLU,border=BLU,a=appear(t,.1)*(1-appear(t,2.2,.2)))
        pill(d,(W//2,330),'SIEMPRE AL MISMO RITMO',mont(48),fg=COP,a=appear(t,2.4))
        a=appear(t,2.4)
        if a>0:
            y0=1500; pts=[(100+x, y0+60*__import__('math').sin(x/18+t*12)) for x in range(0,881,4)]
            d.line(pts,fill=BLU+(int(255*a),),width=6)
            stext(d,(W//2,1620),'32.768 Hz',mont(64),WH,a)
    elif name=='r08':
        stext(d,(W//2,320),'¿POR QUÉ ESE NÚMERO?',mont(54),WH,appear(t,.05))
        stext(d,(W//2,470),'2¹⁵ = 32.768',mont(110),COP,appear(t,1.5,.2))
    elif name=='r09':
        k=int(max(0,min(15,(t-.1)/4.2*15)))
        v=32768>>k
        stext(d,(W//2,330),f'{v:,}'.replace(',','.')+' Hz',mont(110),COP if k<15 else GRN,appear(t,.05))
        stext(d,(W//2,460),f'÷2  ×{k}' if k<15 else '1 PULSO POR SEGUNDO',mont(52),WH,appear(t,.2))
    elif name=='r10':
        label(d,t,'UN PULSO → UN PASO',size=48,col=COP)
        for i in range(4):
            tt=t-(.5+i)
            if 0<=tt<.5: stext(d,(W//2,1500),'TIC',mont(150),WH,1-ease(tt/.5))
    elif name=='r11':
        label(d,t,'ANTES DEL CUARZO',col=COP)
        stext(d,(W//2,1480),'± 5 a 20 s / DÍA',mont(80),RED,appear(t,2.1,.2))
    elif name=='r12':
        label(d,t,'CUARZO BARATO',col=GRN,border=GRN)
        stext(d,(W//2,1480),'± 15 s / MES',mont(96),GRN,appear(t,.3,.2))
    elif name=='r13':
        a=appear(t,.3,.6); cx,cy=W//2,760
        d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
        d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
        stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
        stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,1.3,.6))
    return im
FLASH={'r01','r03','r08','r11','r13'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/rel/frames/{name}/{k+1:04d}.png'
            if os.path.exists(p) and os.path.getsize(p)>1000: im=Image.open(p).convert('RGB')
            else: im=Image.new('RGB',(648,1152),(0,0,0)); print('MISSING',p,file=sys.stderr)
            im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2))
            if name=='r13': im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),.45)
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
