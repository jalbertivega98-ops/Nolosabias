import json
W = json.load(open('audio/words.json')); OFF = .25
FIX = {'Bajao,': 'bajau,', 'llevan': 'lleva', 'boca': 'bocanada.', 'nada.': '', 'apneistas': 'apneístas', '1': 'uno:'}
W2 = []
for i, w in enumerate(W):
    w['w'] = FIX.get(w['w'], w['w'])
    if w['w'] == '' : W2[-1]['e'] = w['e']; continue
    if w['w'] == 'los' and i + 1 < len(W) and W[i + 1]['w'] == 'genes.': w['w'] = 'en los'
    W2.append(w)
W = W2
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02d}:{s:05.2f}'
def srt(x): ms = int(round(x * 1000)); return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}'
groups, cur = [], []
for w in W:
    cur.append(w); txt = ' '.join(x['w'] for x in cur)
    if w['w'][-1] in '.,?!:' or len(cur) >= 4 or len(txt) > 20: groups.append(cur); cur = []
if cur: groups.append(cur)
head = open('/home/user/inf/subs.ass').read().split('[Events]')[0]
ev = ['[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']; S = []
for k, gp in enumerate(groups):
    a = gp[0]['s'] + OFF; b = (groups[k + 1][0]['s'] + OFF) if k + 1 < len(groups) else gp[-1]['e'] + OFF + .4
    b = min(b, gp[-1]['e'] + OFF + .6); txt = ' '.join(x['w'] for x in gp)
    ev.append(f'Dialogue: 0,{ts(a)},{ts(b)},S,,0,0,0,,{txt.upper()}'); S.append(f'{k+1}\n{srt(a)} --> {srt(b)}\n{txt}\n')
open('subs.ass', 'w').write(head + '\n'.join(ev) + '\n'); open('del/subtitulos.srt', 'w').write('\n'.join(S))
print(len(groups)); print('\n'.join(ev[2:12]))
