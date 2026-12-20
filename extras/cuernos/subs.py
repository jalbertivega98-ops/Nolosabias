import json
W=json.load(open('words.json')); END=48.2
fix={'Ellas,':'Ellas'}
ch=[];cur=[]
for w,a,b in W:
    cur.append([fix.get(w,w),a,b])
    txt=' '.join(x[0] for x in cur)
    if w[-1] in '.?,:' or len(txt)>=20:
        ch.append(cur);cur=[]
if cur: ch.append(cur)
ev=[]
for i,c in enumerate(ch):
    t=' '.join(x[0] for x in c).replace(' %',' %')
    a=c[0][1]; b=ch[i+1][0][1] if i+1<len(ch) else END
    b=min(b,c[-1][2]+0.6)
    ev.append((a,b,t))
def ts(x,srt=False):
    h=int(x//3600); m=int(x%3600//60); s=x%60
    return f"{h:02d}:{m:02d}:{s:06.3f}".replace('.',',') if srt else f"{h}:{m:02d}:{s:05.2f}"
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Montserrat,72,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,6,2,2,60,60,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
srt=[]
for i,(a,b,t) in enumerate(ev):
    if 'sabías' not in t.lower() and not t.startswith('El mundo') and t not in ('mundo tiene más','historias.'):
        hdr+=f"Dialogue: 0,{ts(a)},{ts(b)},Default,,0,0,0,,{t.upper()}\n"
    srt.append(f"{i+1}\n{ts(a,1)} --> {ts(b,1)}\n{t}\n")
open('subs.ass','w').write(hdr); open('subtitulos.srt','w').write('\n'.join(srt)); print(len(ev))
