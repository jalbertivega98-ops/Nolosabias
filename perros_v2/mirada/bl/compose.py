# Montaje: 648x1152 → 1080x1920, HUD de marca (Montserrat/Inter, cobre), destellos en cortes, grade.
import sys, os, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'/home/user/mir/bl')
src=open('/home/user/mir/bl/shots.py').read(); i=src.index('SHOTS = ['); j=src.index(')]',i)+2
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
    BLU=(130,200,255); ORG=(255,160,80); PNK=(255,120,180)
    if name=='o01':
        stext(d,(W//2,330),'CUANDO TE MIRA',mont(72),WH,appear(t,.05))
        stext(d,(W//2,440),'A LOS OJOS…',mont(72),WH,appear(t,.6))
        pill(d,(W//2,1480),'COMO UNA MADRE Y SU BEBÉ',mont(44),fg=PNK,border=PNK,a=appear(t,2.3))
    elif name=='o02':
        stext(d,(W//2,300),'2015',mont(96),COP,appear(t,.05))
        pill(d,(W//2,420),'JAPÓN',mont(42),a=appear(t,.4))
        if t>2.6:
            stext(d,(W//2,1420),'OXITOCINA',mont(96),PNK,appear(t,2.65,.2))
            stext(d,(W//2,1530),'LA HORMONA DEL APEGO',mont(46),WH,appear(t,2.9))
    elif name=='o03':
        label(d,t,'A LOS DOS LES SUBE',size=52,col=PNK,border=PNK)
        pill(d,(W//2,1520),'CUANTO MÁS SE MIRAN, MÁS SUBE',mont(40),a=appear(t,2.7))
    elif name=='o04':
        stext(d,(W//2,320),'LOBOS CRIADOS',mont(66),WH,appear(t,.05))
        stext(d,(W//2,420),'POR PERSONAS',mont(66),WH,appear(t,.3))
        pill(d,(W//2,1480),'NO PASABA NADA',mont(52),fg=RED,border=RED,a=appear(t,1.2))
    elif name=='o05':
        stext(d,(W//2,300),'2022',mont(96),COP,appear(t,.05))
        a1=appear(t,2.1)*(1-appear(t,4.9,.2))
        pill(d,(W//2,420),'CUANDO VUELVES A CASA',mont(44),a=a1)
        if t>5.0:
            stext(d,(W//2,1400),'SE LE LLENAN LOS OJOS',mont(56),WH,appear(t,5.1))
            stext(d,(W//2,1500),'DE LÁGRIMAS',mont(72),BLU,appear(t,5.4))
        if t>7.15: pill(d,(W//2,1640),'CON UN CONOCIDO, NO',mont(42),a=appear(t,7.2))
    elif name=='o06':
        stext(d,(W//2,320),'Y MIENTRAS TE MIRA,',mont(56),WH,appear(t,.05))
        stext(d,(W//2,420),'TE ESTÁ OLIENDO',mont(64),BLU,appear(t,.5))
        if t>2.2:
            stext(d,(W//2,1400),'300 MILLONES',mont(92),COP,appear(t,2.3,.2))
            stext(d,(W//2,1500),'DE RECEPTORES DEL OLFATO',mont(42),WH,appear(t,2.5))
        if t>5.0: pill(d,(W//2,1640),'TÚ: UNOS 6 MILLONES',mont(44),a=appear(t,5.05))
    elif name=='o07':
        stext(d,(W//2,320),'HUELE EN ESTÉREO',mont(70),WH,appear(t,.05))
        pill(d,(W//2,1440),'CADA FOSA NASAL POR SEPARADO',mont(38),a=appear(t,.2))
        if t>3.2: stext(d,(W//2,1580),'SABE DE QUÉ LADO VIENE',mont(50),COP,appear(t,3.25))
    elif name=='o08':
        stext(d,(W//2,320),'¿MIDE EL TIEMPO',mont(64),WH,appear(t,.05))
        stext(d,(W//2,420),'CON TU OLOR?',mont(64),COP,appear(t,.4))
        pill(d,(W//2,1440),'TU OLOR SE APAGA DURANTE EL DÍA',mont(36),a=appear(t,2.4))
        if t>4.6: stext(d,(W//2,1580),'SABE CUÁNDO VAS A VOLVER',mont(48),WH,appear(t,4.65))
    elif name=='o09':
        stext(d,(W//2,320),'TE AVISA DE QUE',mont(60),WH,appear(t,.05))
        stext(d,(W//2,420),'TE BAJA EL AZÚCAR',mont(64),ORG,appear(t,.4))
        a=appear(t,.6); x0,y0,w,h=160,1300,760,260
        d.rounded_rectangle([x0-30,y0-70,x0+w+30,y0+h+40],radius=22,fill=(8,12,20,int(200*a)),outline=COP+(int(255*a),),width=3)
        d.text((x0,y0-36),'GLUCOSA',font=mont(32),fill=WH+(int(255*a),),anchor='lm')
        pts=[]; k=min(1,max(0,(t-.6)/3.)); N=int(w*k)
        for i in range(N):
            u=i/w; v=.25+.55*ease(max(0,(u-.2)/.8)); pts.append((x0+i,y0+h*v))
        if len(pts)>1: d.line(pts,fill=ORG+(int(255*a),),width=6)
        if t>3.1:
            aa=appear(t,3.15,.15)
            d.ellipse([x0+w-60,y0-60,x0+w,y0],fill=RED+(int(255*aa),)); d.text((x0+w-30,y0-30),'!',font=mont(40),fill=WH+(int(255*aa),),anchor='mm')
            pill(d,(W//2,1700),'ANTES DE QUE LO NOTES TÚ',mont(40),a=aa)
    elif name=='o10':
        stext(d,(W//2,320),'SU NARIZ ES ÚNICA',mont(66),WH,appear(t,.05))
        pill(d,(W//2,1440),'NINGÚN OTRO PERRO TIENE SUS SURCOS',mont(34),a=appear(t,2.75))
        if t>5.2: stext(d,(W//2,1580),'COMO TU HUELLA DACTILAR',mont(50),COP,appear(t,5.25))
    elif name=='o11':
        if t<3.5:
            a=appear(t,.1)*(1-appear(t,3.3,.25))
            stext(d,(W//2,330),'¿Y TU PERRO?',mont(80),WH,a)
            stext(d,(W//2,450),'¿QUÉ HACE QUE NUNCA',mont(54),COP,a)
            stext(d,(W//2,530),'HAS ENTENDIDO?',mont(54),COP,a)
        else:
            a=appear(t,3.95,.6); cx,cy=W//2,760
            d.ellipse([cx-120,cy-120,cx+120,cy+120],outline=COP+(int(255*a),),width=16)
            d.ellipse([cx-22,cy-22,cx+22,cy+22],fill=COP+(int(255*a),))
            stext(d,(cx,cy+230),'¿NO LO SABÍAS?',mont(96),WH,a)
            stext(d,(cx,cy+340),'El mundo tiene más historias',inter(46,400),COP,appear(t,5.2,.6))
    return im
FLASH={'n01','n03','n05','n06','n08'}
def frames():
    for name,a,b in SHOTS:
        n=round(b*FPS)-round(a*FPS); dur=n/FPS
        for k in range(n):
            t=k/FPS; p=f'/home/user/mir/frames/{name}/{k+1:04d}.png'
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
