import json,sys,re
idx=json.load(open('/home/user/assets/objv/index.json'))
q=sys.argv[1].lower(); n=int(sys.argv[2]) if len(sys.argv)>2 else 12
lic_ok={'by','cc0','by-sa'}
r=[x for x in idx if re.search(q,(x[1]+' | '+x[2]).lower()) and x[5] in lic_ok]
r.sort(key=lambda x:-x[3])
for x in r[:n]: print(f"{x[3]:5} {x[4]:>8} {x[5]:6} | {x[1][:60]} | {x[6]} | {x[0]}")
