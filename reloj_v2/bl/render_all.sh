#!/bin/bash
cd /home/user/rel/bl
job(){ s=$1; NORT=1 RW=648 RH=1152 SMP=${SMP:-8} OUT=/home/user/rel/frames LP_NUM_THREADS=1 EGL_PLATFORM=surfaceless python3 run_shot.py $s > /home/user/rel/logs/full_$s.log 2>&1; echo "$(date -u +%H:%M) $s $(grep -a DONE /home/user/rel/logs/full_$s.log) $(grep -ac Traceback /home/user/rel/logs/full_$s.log)"; }
export -f job
printf "%s\n" "$@" | xargs -P ${P:-3} -I{} bash -c 'job {}'
