#!/bin/bash
# Hoja de 2 fotogramas por bloque: ../lib/pvall.sh (desde la carpeta del vídeo)
N=$(basename $PWD)
T=$(python3 -c "
import json;t=json.load(open('audio/tl.json'));k=[x for x in t if x not in('K','end')]
print(','.join(str(round(t[a]+(t[b]-t[a])*f,2)) for a,b in zip(k,k[1:]+['end']) for f in (.3,.75)))")
../lib/pvs.sh $N $T "$1"
