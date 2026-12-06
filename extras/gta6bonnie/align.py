import re,json
s=open('narr.txt').read().strip()
sents=[x.strip() for x in re.split(r'(?<=[.?!»])\s+',s) if x.strip()]
sil=[float(x) for x in open('sil.txt').read().split()]
pairs=list(zip(sil[0::2],sil[1::2])); END=86.40
# speech start/end
cands=[(a+b)/2 for a,b in pairs]
L=[len(x) for x in sents]; tot=sum(L)
# speech duration excluding silences approx -> map char pos to time via proportional on speech time
import numpy as np
spt=END-sum(b-a for a,b in pairs)
def t_of_char(c):
    # walk speech time
    target=c/tot*spt; acc=0; prev=0
    for a,b in pairs+[(END,END)]:
        seg=a-prev
        if acc+seg>=target: return prev+(target-acc)
        acc+=seg; prev=b
    return END
cum=np.cumsum(L)[:-1]
# DP: assign each boundary to increasing candidate idx
n=len(cum); m=len(cands); INF=1e9
D=np.full((n+1,m+1),INF); P=np.zeros((n+1,m+1),int); D[0,:]=0
for i in range(1,n+1):
    tt=t_of_char(cum[i-1])
    best=INF;bj=-1
    for j in range(1,m+1):
        if D[i-1,j-1]<best: best=D[i-1,j-1]; bj=j-1
        D[i,j]=best+(cands[j-1]-tt)**2; P[i,j]=bj
j=int(np.argmin(D[n,1:]))+1; idx=[]
for i in range(n,0,-1): idx.append(j-1); j=P[i,j]
idx=idx[::-1]
bounds=[0.0]+[cands[k] for k in idx]+[END]
out=[]
for i,x in enumerate(sents):
    # speech start/end within window
    a,b=bounds[i],bounds[i+1]
    out.append([x,round(a,2),round(b,2)])
json.dump(out,open('sent.json','w'),ensure_ascii=False,indent=0)
for x,a,b in out: print(f"{a:6.2f} {b:6.2f} {x}")
