#!/bin/bash
# get.sh name uid
cd /home/user/assets/objv
p=$(python3 -c "import json,gzip;print(json.load(open('paths.json'))['$2'])")
[ -s glb/$1.glb ] && exit 0
code=$(curl -sL -m 300 -o glb/$1.glb -w "%{http_code}" https://huggingface.co/datasets/allenai/objaverse/resolve/main/$p)
echo "$1 $code $(stat -c%s glb/$1.glb)"
