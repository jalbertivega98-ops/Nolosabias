#!/bin/bash
# Uso desde la carpeta del vídeo: ../lib/pvs.sh nombre t1,t2,...  → preview/nombre.jpg
N=$1; T=$2; rm -f preview/t*.jpg; timeout 300 node ../lib/shot.mjs $T "$3" 2>&1 | grep -E "^\[err\]|Error" ; python3 ../lib/sheet.py preview/$N.jpg $(ls preview/t*.jpg | sort -t t -k2 -V)
