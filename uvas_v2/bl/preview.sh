#!/bin/bash
# fotograma central (o fracción F) de cada plano en baja
mkdir -p /home/user/uv/prev /home/user/uv/logs
run(){ s=$1; n=$(cd /home/user/uv/bl && python3 -c "
import re;src=open('shots.py').read();i=src.index('SHOTS=[');j=src.index(')]',i)+2
ns={};exec(src[i:j],ns)
for n,a,b in ns['SHOTS']:
  if n=='$s': print(max(1,int((round(b*24)-round(a*24))*${F:-0.5})))"); rm -f /home/user/uv/prev/$s/$(printf %04d $n).png
 RW=270 RH=480 SMP=${SMP:-3} OUT=/home/user/uv/prev LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless python3 /home/user/uv/bl/run_shot.py $s $n $n > /home/user/uv/logs/prev_$s.log 2>&1; echo "$s $(grep -c Traceback /home/user/uv/logs/prev_$s.log) $(grep DONE /home/user/uv/logs/prev_$s.log)"; cp /home/user/uv/prev/$s/$(printf %04d $n).png /home/user/uv/prev/$s.png 2>/dev/null; }
export -f run
printf "%s\n" "$@" | xargs -P 3 -I{} bash -c 'run {}'
