import sys,re,json
t=open(f'/mnt/project-files/nolosabias-{sys.argv[1]}/publicacion.md').read()
title=re.search(r'\*\*Título/portada:\*\* (.*)',t).group(1).strip()
body=re.search(r'\*\*Texto:\*\*\n(.*?)\n\n\*\*Hashtags',t,re.S).group(1).strip()
tags=re.search(r'\*\*Hashtags:\*\*\n(.*)',t).group(1).strip()
pin=re.search(r'\*\*Comentario para fijar:\*\* (.*)',t).group(1).strip()
ig=body+'\n\n'+tags.replace(' #tiktokespaña','').replace(' #aprendeentiktok','')
tk=body+'\n\n'+tags
json.dump({'title':title,'ig':ig,'tk':tk,'pin':pin},open(f'/tmp/cap_{sys.argv[1]}.json','w'),ensure_ascii=False)
print(json.dumps({'title':title,'pin':pin},ensure_ascii=False))
