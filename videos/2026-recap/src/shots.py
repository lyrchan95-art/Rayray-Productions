# shot -> (footage, wall no., tag, start frame, speed, (fx,fy) zoom focus, zoom from,to ; landscape: mode f=full p=panel, start, speed, focus, z0,z1)
P=lambda f,tag,a,sp,fx=.5,fy=.45,z0=1.0,z1=1.06,l='f',la=None,ls=None,lx=.5,ly=.5,l0=1.0,l1=1.05:dict(f=f,tag=tag,a=a,sp=sp,fx=fx,fy=fy,z0=z0,z1=z1,l=l,la=a if la is None else la,ls=ls or sp,lx=lx,ly=ly,l0=l0,l1=l1)
S={
'en1':{
 '1a0a':P('1a0a','Pawfé',36,1.2,.5,.3,1.0,1.08,l='p'),
 'b9a7':P('b9a7','Hamster Metropolis',4,1.3,.35,.45,1.0,1.12),
 '51fe':P('51fe','Saguaro Cat Scramble',2,1.3,.25,.97,1.0,1.18,l0=1.0,l1=1.08,lx=.4,ly=.55),
 'eb63':P('eb63','bento!',30,1.35,.5,.3,1.0,1.08,l='p'),
 '247b':P('247b','Little Pals Zoo',30,1.0,.5,.45,1.0,1.08),
 'fd97':P('fd97','Burnout Bee',62,1.0,.4,.35,1.0,1.08,l='p'),
 '7ccd':P('7ccd','Hatchling Purr',20,2.0,.5,.45,1.0,1.18,l0=1.0,l1=1.15,ly=.55),
 'f875':P('f875','Focus Age',60,1.0,.5,.4,1.0,1.05,l='p'),
 '9eb6':P('9eb6','Inside iPhone 18 Pro',4,.95,.5,.3,1.0,1.06,l0=1.12,l1=1.16,lx=.1,ly=.45),
 'f473':P('f473','Fathom',18,1.5,.5,.5,1.0,1.0,l0=1,l1=1),
 '8883':P('8883','Genzō',16,1.12,.5,.35,1.0,1.06,l='p'),
 '1040':P('1040','Route 92',6,1.2,.5,.6),
 'f8e6':P('f8e6','StampDay',8,1.4,.5,.4,l='p'),
 'f4ba':P('f4ba','The Gilded Cage',22,1.4,.5,.4,1.0,1.08),
},
'en2':{
 '3f04':P('3f04','',2,.52,.5,.0,1.3,1.5,lx=1,ly=.35,l0=1.6,l1=1.75),
 'dc08':P('dc08','Fragrant Harbour 1841',14,.92,.5,.6,1.0,1.08),
 '6dab':P('6dab','Field Notes, 1887',0,.8,.5,.12,1.0,1.16,l='p'),
 'afd2':P('afd2','Bento, after hours',22,.95,.5,.4,1.0,1.04,l='p'),
 '6bfc':P('6bfc','REEL',4,1.0,.4,.4,1.0,1.08,lx=.4,ly=.6),
 '0008':P('0008','Millennium 2000',2,.75,.5,.4,1.0,1.08,l0=1.02,l1=1.1,lx=.2,ly=.9),
 'b1fa':P('b1fa','The Hollow Clock',22,1.1,.5,.3,1.0,1.05,l='p'),
 '3f04b':P('3f04','Thirteen O’Clock',8,.9,.5,.04,1.5,1.85,lx=.95,ly=.3,l0=1.7,l1=2.0),
 'd68c':P('d68c','Biscuit Halt',14,1.0,.5,.55,1.0,1.14,l0=1.0,l1=1.12),
 '3689':P('3689','Snow Globe Hong Kong',30,1.1,.5,.45,1.0,1.1,lx=.5,ly=.4,l0=1.1,l1=1.22),
 '9d75':P('9d75','Coralhold',24,1.2,.5,.5,1.0,1.06,l0=1.0,l1=1.05),
},
'yue':{
 '1040':P('1040','Route 92',4,.88,.5,.6),
 '1598':P('1598','Bento Sticker Box',6,1.0,.5,.4,l='p'),
 '3689':P('3689','香港落雪',36,.92,.5,.45,1.0,1.12,lx=.5,ly=.4,l0=1.1,l1=1.25),
 '8240':P('8240','貓步時光',2,1.0,.5,.5,1.0,1.04),
 'd98e':P('d98e','Idea2Proto',10,.68,.4,.55,1.15,1.25,l0=1.45,l1=1.6,lx=.28,ly=.45),
 'd4f4':P('d4f4','AI 用途配對',6,.8,.4,.95,1.25,1.4,l0=1.15,l1=1.3,lx=.72,ly=.85),
 'ea44':P('ea44','Watercolor Cantonese',4,.9,.5,.4,l='p'),
 '51fe':P('51fe','Saguaro Cat Scramble',8,1.4,.25,.97,1.0,1.12,lx=.4,ly=.55),
 'f8e6':P('f8e6','StampDay',8,1.4,.5,.4,l='p'),
 'f4ba':P('f4ba','The Gilded Cage',22,1.4,.5,.4,1.0,1.08),
}}

for v in S:
    for k,y in(('51fe',300),('d4f4',290)):
        if k in S[v]:S[v][k]['cy']=y
