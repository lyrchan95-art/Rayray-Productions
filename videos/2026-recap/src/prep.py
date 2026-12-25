import json,sys;sys.path.insert(0,'bin')
from shots import S
o={k:i for i,k,_ in json.load(open('order.json'))}
for v in S:
    for s in S[v].values():s['no']=o[s['f']]
json.dump(S,open('shots.json','w'),ensure_ascii=False)
