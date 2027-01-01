#!/bin/bash
# preview.sh F shot... : renderiza el frame en la fracción F de cada plano a 270x480
F=$1; shift
cd /home/user/pue/bl
for s in "$@"; do echo $s; done | xargs -P ${P:-3} -I{} bash -c '
s={}; n=$(python3 -c "import sys;sys.path.insert(0,\".\");import importlib,re;src=open(\"shots.py\").read();S=eval(src[src.index(\"SHOTS = \")+8:src.index(\")]\")+2]);d=dict((a,(b,c)) for a,b,c in S);b,c=d[\"$s\"];print(max(1,int((round(c*24)-round(b*24))*'$F')))")
rm -rf /tmp/pv/$s; NORT=1 RW=270 RH=480 SMP=${SMP:-6} OUT=/tmp/pv LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless python3 run_shot.py $s $n $n > /home/user/pue/logs/pv_$s.log 2>&1
cp /tmp/pv/$s/$(printf %04d $n).png /home/user/pue/prev/$s.png 2>/dev/null || { echo FAIL $s; grep -a -A3 Traceback /home/user/pue/logs/pv_$s.log | tail -4; }'
