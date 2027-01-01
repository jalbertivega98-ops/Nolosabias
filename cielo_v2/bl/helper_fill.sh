#!/bin/bash
# mantiene 4 procesos: cuando hay hueco y no quedan planos en cola, lanza un ayudante en la mitad restante del plano con más fotogramas pendientes
cd /home/user/cie/bl
while true; do
  n=$(pgrep -fc "python3 run_shot.py c")
  q=$(pgrep -fc "render_all.sh")
  sel=$(python3 - <<'PY'
import os
src=open('shots.py').read();S=eval(src[src.index('SHOTS = ')+8:src.index(')]')+2])
best=None
for a,b,c in S:
    N=round(c*24)-round(b*24); d=f'/home/user/cie/frames/{a}'
    if not os.path.isdir(d): continue
    miss=[k for k in range(1,N+1) if not os.path.exists(f'{d}/{k:04d}.png')]
    if len(miss)>0 and (best is None or len(miss)>best[1]): best=(a,len(miss),miss[len(miss)//2])
print(f'{best[0]} {best[2]}' if best else '')
PY
)
  all_started=$(python3 -c "
import os
src=open('shots.py').read();S=eval(src[src.index('SHOTS = ')+8:src.index(')]')+2])
print(all(os.path.isdir(f'/home/user/cie/frames/{a}') for a,b,c in S))")
  if [ "$n" -lt 4 ] && [ "$all_started" = True ] && [ -n "$sel" ]; then
    set -- $sel
    NORT=1 RW=648 RH=1152 SMP=8 OUT=/home/user/cie/frames LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless setsid nohup python3 run_shot.py $1 $2 > /home/user/cie/logs/help_$1_$2.log 2>&1 &
    echo "$(date -u +%H:%M) helper $1 from $2"
  fi
  [ "$n" -eq 0 ] && [ "$q" -eq 0 ] && [ -z "$sel" ] && break
  sleep 60
done
