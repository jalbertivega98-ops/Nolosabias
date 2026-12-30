#!/bin/bash
# Render final de todos los planos (reanudable: los fotogramas existentes se saltan)
cd /root/work/sub2/bl
job(){ s=$1; RW=648 RH=1152 SMP=6 OUT=/root/work/sub2/frames LP_NUM_THREADS=2 EGL_PLATFORM=surfaceless python3 run_shot.py $s > /root/work/sub2/logs/full_$s.log 2>&1; echo "$(date -u +%H:%M) $s $(grep DONE /root/work/sub2/logs/full_$s.log) $(grep -c Traceback /root/work/sub2/logs/full_$s.log)"; }
export -f job
printf "%s\n" ${@:-$(for i in $(seq 1 39); do printf "s%02d " $i; done)} | xargs -P 3 -I{} bash -c 'job {}'
echo ALLDONE
