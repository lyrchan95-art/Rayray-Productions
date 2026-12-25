import json,html,sys
sys.path.insert(0,'bin');from shots import S
D='/home/user/Rayray-Productions/videos/2026-recap/';o=json.load(open('order.json'));names={i:html.unescape(t) for i,_,t in o}
f=lambda t:f'{int(t//3600):02d}:{int(t//60%60):02d}:{int(t%60):02d},{int(round(t%1*1000))%1000:03d}'
nm={'en1':'1-eighty','en2':'2-time-machine','yue':'3-cantonese'};use={}
for v in S:
    T=json.load(open(f'tl_{v}.json'));c=[k for l in T['lines'] for k in l['cards']];out=[]
    for i,k in enumerate(c):
        e=min(k[-1][2]+.45,c[i+1][0][1]-.05 if i+1<len(c) else 60);t=''
        for w in k:t+=(' ' if t and (v!='yue' or t[-1].isascii() and t[-1].isalnum() or w[0][0].isascii()) else '')+w[0]
        out.append(f"{i+1}\n{f(k[0][1])} --> {f(e)}\n{t}\n")
    open(D+f'rayraycoding-2026-{nm[v]}.srt','w').write('\n'.join(out))
    for s in S[v].values():use.setdefault(next(i for i,k,_ in o if k==s['f']),[]).append({'en1':'1','en2':'2','yue':'3'}[v])
L=['# The 80: numbered list behind the videos','','When someone comments a number, this is the app it points to. Numbers match the wall and the on-screen "No." tags.','','| No. | App | Featured in video |','|---|---|---|']+[f"| {i} | {names[i].replace('|','/')} | {', '.join(sorted(set(use.get(i,[]))))} |" for i in range(1,81)]
L+=['','Not counted: two short films (One String, Pair Programming with Mika) and one paper planner (Still Water 2027).','Some apps on the wall are earlier or companion versions of another entry, such as the two Millennium 2000 pages.']
open('/tmp/claude-0/s/887863906040/scratchpad/work/app-list.md','w').write('\n'.join(L)+'\n')
