import sys,json
n,date,net=sys.argv[1],sys.argv[2],sys.argv[3]
c=json.load(open(f'/tmp/cap_{n}.json'))
B='https://raw.githubusercontent.com/jalbertivega98-ops/enigmia-lab-media/refs/heads/claude/project-thread-ri4ilo'
d={'autoPublish':True,'draft':False,'firstCommentText':'','media':[f'{B}/nolosabias_{n}.mp4'],'videoThumbnailUrl':f'{B}/portada_{n}.png',
 'providers':[{'network':net}],'publicationDate':{'dateTime':date,'timezone':'Europe/Madrid'},'text':c['ig' if net=='instagram' else 'tk']}
if net=='instagram': d['instagramData']={'type':'REEL','showReelOnFeed':True}
else: d['tiktokData']={'privacyOption':'PUBLIC_TO_EVERYONE','title':c['title']}
print(json.dumps(d,ensure_ascii=False))
