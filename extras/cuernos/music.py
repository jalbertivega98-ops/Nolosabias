import numpy as np, json, wave
from scipy.signal import butter, sosfilt
SR=48000; segs=json.load(open('segs.json')); DUR=segs[-1][2]
n=int(SR*DUR); t=np.arange(n)/SR; rng=np.random.default_rng(30)
def env(a,b,c,d): return np.clip((t-a)/max(b-a,1e-3),0,1)*np.clip((d-t)/max(d-c,1e-3),0,1)
def lpf(x,fc): return sosfilt(butter(2,fc,'low',fs=SR,output='sos'),x)
def saw(f,ph=0): return 2*((f*t+ph)%1)-1
L=np.zeros(n); R=np.zeros(n)
d=sum(a*np.sin(2*np.pi*f*t+0.3*np.sin(2*np.pi*.07*t)) for f,a in [(55,.5),(110,.3)])*env(0,.5,DUR-2.5,DUR); L+=d*.3; R+=d*.3
Am=[110,130.81,164.81]; F=[87.31,110,130.81,174.61]; C=[130.81,164.81,196]; G=[98,123.47,146.83]; Dm=[73.42,87.31,110]; E=[82.41,103.83,123.47]
ch=[Am,Dm,Am,F,C,G,E,Dm,Am,F,Am,C]
for i,(k,a,b) in enumerate(segs):
    e=env(a-.4,a+.6,b-.2,b+.6)
    for f in ch[i%len(ch)]:
        for det,pan in [(-.1,0),(.1,1)]:
            s=saw(f*(1+det/100*7),rng.random())*e*.03
            if pan==0: L+=s
            else: R+=s
L=lpf(L,900); R=lpf(R,900)
for k in np.arange(segs[1][1],segs[-2][2],.5):
    tt=t-k; m=(tt>0)&(tt<.4); p=np.zeros(n); p[m]=np.sin(2*np.pi*55*tt[m])*np.exp(-tt[m]*9); L+=p*.25; R+=p*.25
for k in np.arange(segs[3][1],segs[-2][2],.25):
    i0=int(k*SR); m=min(n-i0,2400)
    if m>0: h=rng.standard_normal(m)*np.exp(-np.arange(m)/300)*.03; L[i0:i0+m]+=h; R[i0:i0+m]+=h
for k,a,b in segs[1:]:
    tt=t-(a-1.2); m=(tt>0)&(tt<1.2); nz=rng.standard_normal(n)
    r=np.zeros(n); r[m]=nz[m]*(tt[m]/1.2)**2*.06; r=sosfilt(butter(2,[800,6000],'band',fs=SR,output='sos'),r); L+=r; R+=r
# impactos graves en el giro y en los disparos
for k in [1.0, 14.75, 36.55, 38.6]:
    tt=t-k; m=(tt>0)&(tt<1.5); p=np.zeros(n); p[m]=np.sin(2*np.pi*40*tt[m])*np.exp(-tt[m]*3); L+=p*.6; R+=p*.6
st=np.stack([L,R],1); st=st/np.max(np.abs(st))*.8
with wave.open('music.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
