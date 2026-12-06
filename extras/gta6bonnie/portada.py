import sys; sys.argv=['x','segs.json','x']
exec(open('render.py').read().split("if __name__")[0])
CUR['bg']=BGC['neon']
im=Image.fromarray(np.clip(BG['neon']+GRAIN[0],0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
logo(d, W/2, 200, 56); text(d,(W/2,300),'NO LO SABÍAS',50,WH,'Black')
text(d,(W/2,470),'¿JASON Y LUCÍA',100,WH,'Black'); text(d,(W/2,590),'SON ELLOS?',100,PINK,'Black')
sun(d, W/2, 1130, 300, 1)
d.rectangle([0,1380,W,H],fill=(16,6,26))
old_couple(d, W/2-230, 1390, 1.0, .9, col=SEP); neon_couple(d, W/2+220, 1390, 1.0, 1)
d.rounded_rectangle([110,1490,W-110,1680],30,fill=(40,14,50),outline=CU,width=6)
text(d,(W/2,1555),'BONNIE Y CLYDE',74,CU,'Black'); text(d,(W/2,1635),'la pareja real de 1930',42,WH,'SemiBold',fam=FI)
text(d,(W/2,1780),'GTA 6 · TEORÍA',38,DIM,'SemiBold',fam=FI)
im.save('out/portada.png')
