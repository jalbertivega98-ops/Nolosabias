import json,re
s=json.load(open('sent.json'))
sil=[float(x) for x in open('sil.txt').read().split()]; pairs=list(zip(sil[0::2],sil[1::2]))
def speech_end(a,b):
    e=b
    for x,y in pairs:
        if a<x<b and y>=b-0.3: e=x
    return e
def wrap(t,maxc=30):
    lines=['']
    for x in t.split():
        if len(lines[-1])+len(x)+1>maxc and lines[-1]: lines.append(x)
        else: lines[-1]=(lines[-1]+' '+x).strip()
    return lines
def bal(c):
    if len(c)<=28: return [c]
    w=c.split(); best=None
    for i in range(1,len(w)):
        a=' '.join(w[:i]); b=' '.join(w[i:]); sc=max(len(a),len(b))
        if best is None or sc<best[0]: best=(sc,[a,b])
    return best[1]
def ts(x,srt=False):
    h=int(x//3600); m=int(x%3600//60); sec=x%60
    return f"{h:02d}:{m:02d}:{sec:06.3f}".replace('.',',') if srt else f"{h}:{m:02d}:{sec:05.2f}"
ev=[]
for txt,a,b in s:
    txt=txt.replace('GTA seis','GTA 6')
    a0=a if a==0 else a+0.05
    e=speech_end(a,b)
    import math
    k=max(1,math.ceil(len(txt)/56)); words=txt.split(); target=len(txt)/k
    chunks=[];cur=''
    for w in words:
        if cur and len(cur)>=target*0.85 and len(chunks)<k-1: chunks.append(cur); cur=w
        else: cur=(cur+' '+w).strip()
    chunks.append(cur)
    tot=sum(len(c) for c in chunks); t=a0
    for c in chunks:
        d=(e-a0)*len(c)/tot; ev.append((t,t+d,c)); t+=d
ass=open('/root/work/src_pol/subs.ass').read().split('[Events]')[0]+'[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
srt=[]
for i,(a,b,c) in enumerate(ev):
    lines=bal(c)
    if not (c.startswith('¿NO LO SAB') or c.startswith('El mundo tiene')):
        ass+=f"Dialogue: 0,{ts(a)},{ts(b)},Default,,0,0,0,,"+'\\N'.join(lines)+"\n"
    srt.append(f"{i+1}\n{ts(a,1)} --> {ts(b,1)}\n"+'\n'.join(lines)+'\n')
open('subs.ass','w').write(ass); open('subtitulos.srt','w').write('\n'.join(srt))
print(len(ev))
