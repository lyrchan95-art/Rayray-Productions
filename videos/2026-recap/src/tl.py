import json,re,sys
W='/tmp/claude-0/s/887863906040/scratchpad/work/'
# (cards, shot, extra gap before)
V={
'en1':dict(vo='en1a',grid=.5,lead=.0,lines=[
 ('Eighty apps.|One year.|Zero chill.','wall_in',0),
 ("I built a puppy café|that's always hiring.",'1a0a',.4),
 ('A hamster city,|running on a brick phone.','b9a7',.2),
 ('A cat,|outrunning a monsoon.','51fe',.2),
 ('And lunch...|made of stickers.','eb63',.2),
 ('Then I got feelings.','247b',.3),
 ('A bee,|for burnout days.','fd97',.2),
 ('An egg you keep warm.','7ccd',.4),
 ('A test, for how old|your attention is.','f875',.4),
 ('Then I got nerdy.','9eb6',.3),
 ('I took an iPhone apart,|piece by piece.','9eb6',0),
 ('I dove to the|bottom of the sea.','f473',.5),
 ('I made a film camera...|that makes you wait|seven hours.','8883',.4),
 ('Some are games.','1040',.4),('Some are tools.','f8e6',.2),('Some are just|beautiful.','f4ba',.2),
 ('Eighty tiny worlds.','wall_mid',.9),('And every one started|with, “what if?”','wall_mid',0),
 ('So, pick a number.|One to eighty.','end',1.3)]),
'en2':dict(vo='en2a',grid=.375,lead=.0,lines=[
 ('In twenty twenty-six,|I built a time machine.|By accident.','3f04',0),
 ('First stop,|eighteen forty-one.|Hong Kong,|by lantern light.','dc08',0),
 ('Eighteen eighty-seven.|An unfinished journal,|waiting for you|to finish it.','6dab',0),
 ('Nineteen seventy-five.|A Hong Kong diner,|packing lunch|after hours.','afd2',0),
 ('Nineteen eighty-four.|Plastic cameras.|You earn the roll.','6bfc',0),
 ('Two thousand.|Baggy jeans.|Butterfly everything.','0008',0),
 ('Then the clocks|got strange.','b1fa',.1),('One lost a hand.','b1fa',0),('One struck thirteen.','3f04b',0),
 ('So I built places|to wait.','d68c',.2),('A little station,|with the lamp still lit.','d68c',0),
 ('A whole city, snowing,|under glass.','3689',.1),
 ("And one castle|that couldn't pick|just one world.",'9d75',.1),
 ('Eighty worlds.|One year.|Where would you|go first?','wall_mid',.1),
 ('Pick a number.|One to eighty.','end',.9)]),
'yue':dict(vo='yuea',grid=.3125,lead=.0,lines=[
 ('人哋煲劇，|我煲 app。','wall_win',0),('一年，八十個。','wall_win',0),
 ('九十二號巴士，|我自己揸入西貢。','1040',.3),
 ('尾班電車上面，|執到個飯盒。','1598',.2),
 ('成個香港落緊雪，|塞咗入個玻璃球度。','3689',.2),
 ('婆婆留低本手帳，|鈴鐺一響，|就返到長安、|江戶、昭和。','8240',.2),
 ('想整 app，|又唔識寫 code？|講出嚟就得。','d98e',.4),
 ('生意唔知點用 AI？|傾三分鐘，|好過自己諗三個月。','d4f4',.4),
 ('遊客嚟到香港？|教埋佢講「唔該」。','ea44',.4),
 ('有啲好玩。','51fe',.4),('有啲好用。','f8e6',.4),('有啲，|純粹係靚。','f4ba',.4),
 ('八十個細細個|嘅世界，|全部都係由一句|「不如」開始。','wall_mid',.9),
 ('你想開邊個先？|揀個號碼，|一到八十。','end',1.4)]),
}
def toks(s):return re.findall(r'[\u3400-\u9fff][，。？！、」]*|「[\u3400-\u9fff][」。，]*|[^\s\u3400-\u9fff「]+',s)
nz=lambda s:re.sub(r'[^\w\u3400-\u9fff]','',s).lower()
def build(v,total=60.0):
    C=V[v];ws=[]
    for t,s,e in json.load(open(W+f'vo/{C["vo"]}.json')):
        t=re.sub(r'\[[^\]]*\]?|\w+\]','',t) if '[' in t or ']' in t else t
        if nz(t):ws.append((nz(t),s,e))
    i=0;out=[];shift=C['lead'];prev=0
    for n,(ln,shot,gap) in enumerate(C['lines']):
        cards=[]
        for c in ln.split('|'):
            tk=[]
            for w in toks(c):
                assert ws[i][0]==nz(w),(v,ws[i],w);tk.append([w,ws[i][1],ws[i][2]]);i+=1
            cards.append(tk)
        s0,e0=cards[0][0][1],cards[-1][-1][2]
        want=max(s0+shift+gap,prev+.12)
        if n:
            g=C['grid'];b=want+.0;k=int(-(-(b-.08)//g))*g+.08   # voice starts 80ms after the beat (the cut)
            want=k
        shift=want-s0
        out.append(dict(shot=shot,src=[s0,e0],at=want,end=e0+shift,cards=[[[w,round(a+shift,3),round(b+shift,3)] for w,a,b in c] for c in cards]));prev=e0+shift
    assert i==len(ws),(v,i,len(ws))
    shots=[]
    for l in out:
        if shots and shots[-1]['shot']==l['shot']:continue
        shots.append(dict(shot=l['shot'],t0=0 if not shots else round(l['at']-.08,3)))
    for a,b in zip(shots,shots[1:]+[dict(t0=total)]):a['t1']=b['t0']
    return dict(v=v,total=total,grid=C['grid'],lines=out,shots=shots,vo_end=prev)
if __name__=='__main__':
    for v in V:
        t=build(v);json.dump(t,open(W+f'tl_{v}.json','w'),ensure_ascii=False)
        print(v,'vo_end',round(t['vo_end'],2),' '.join(f"{s['shot']}:{s['t0']:.2f}+{s['t1']-s['t0']:.2f}" for s in t['shots']))
