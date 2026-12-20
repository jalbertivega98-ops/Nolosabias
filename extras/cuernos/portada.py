import sys; sys.argv=['x','segs.json','x']
exec(open('render.py').read().split("if __name__")[0])
CUR['bg']=BGC['red']
im=Image.fromarray(np.clip(BG['red']+GRAIN[0],0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
logo(d, W/2, 200, 56); text(d,(W/2,300),'NO LO SABÍAS',50,WH,'Black')
text(d,(W/2,440),'¿QUIÉN PONE',110,WH,'Black'); text(d,(W/2,565),'MÁS LOS',110,WH,'Black'); text(d,(W/2,700),'CUERNOS?',140,RED,'Black')
who(d,320,1420,1.45,ELLA,True,1,1); who(d,760,1420,1.45,EL,False,1,1)
text(d,(320,1490),'ELLAS',72,ELLA,'Black'); text(d,(760,1490),'ELLOS',72,EL,'Black')
d.rounded_rectangle([90,1560,W-90,1740],30,fill=(40,14,20),outline=CU,width=6)
text(d,(W/2,1625),'LOS DATOS TE VAN A SORPRENDER',44,WH,'Black'); text(d,(W/2,1695),'y por qué rompen las parejas',42,CU,'SemiBold',fam=FI)
im.save('out/portada.png')
