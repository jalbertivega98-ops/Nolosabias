#!/bin/bash
# render the middle frame of each shot at low res
mkdir -p /root/work/sub2/prev /root/work/sub2/logs
run(){ s=$1; n=$(python3 -c "
import json;TL=json.load(open('/root/work/sub2/orig/submarino/audio/tl.json'))
src=open('/root/work/sub2/bl/shots.py').read();i=src.index('SHOTS=[');j=src.index(']\n',i)+1
ns={'TL':TL};exec(src[i:j],ns)
for n,a,b in ns['SHOTS']:
  if n=='$s': print((round(b*24)-round(a*24))//2)")
 RW=270 RH=480 SMP=2 OUT=/root/work/sub2/prev LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless python3 run_shot.py $s $n $n > /root/work/sub2/logs/prev_$s.log 2>&1; echo "$s $(grep -c Traceback /root/work/sub2/logs/prev_$s.log) $(grep DONE /root/work/sub2/logs/prev_$s.log)"; }
export -f run
printf "%s\n" "$@" | xargs -P 4 -I{} bash -c 'run {}'
