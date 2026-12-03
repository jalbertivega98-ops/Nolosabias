#!/bin/bash
# preview a 60% de cada segmento: cd dogs/N && ../lib/pvd.sh N
N=$1; T=$(python3 -c "
import json,re;tl=json.load(open('audio/tl.json'));ks=[l.split('|')[0] for l in open('/root/work/scripts/$N.txt') if l.strip()]+['end']
print(','.join(str(round(tl[ks[i]]+(tl[ks[i+1]]-tl[ks[i]])*${2:-.6},2)) for i in range(len(ks)-1)))")
timeout 900 ../lib/pv.sh $N $T "sh=4" >/dev/null 2>&1; echo $T
