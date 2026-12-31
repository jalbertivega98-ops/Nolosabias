#!/bin/bash
# Render final por planos (reanudable: salta fotogramas existentes)
cd /home/user/uv/bl
job(){ s=$1; NORT=1 RW=648 RH=1152 SMP=6 OUT=/home/user/uv/frames LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless python3 run_shot.py $s > /home/user/uv/logs/full_$s.log 2>&1; echo "$(date -u +%H:%M) $s $(grep -a DONE /home/user/uv/logs/full_$s.log) $(grep -ac Traceback /home/user/uv/logs/full_$s.log)"; }
export -f job
printf "%s\n" ${@:-$(for i in $(seq 1 21); do printf "u%02d " $i; done)} | xargs -P ${P:-4} -I{} bash -c 'job {}'
echo ALLDONE
