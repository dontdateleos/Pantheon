import json,math
def load(fs):
    R={'pairs':{},'cards':{},'first':[0,0],'rounds':0,'games':0,'draws':0}
    for f in fs:
        d=json.load(open(f))
        for k,v in d['pairs'].items():
            r=R['pairs'].setdefault(k,[0,0,0]); [r.__setitem__(i,r[i]+v[i]) for i in range(3)]
        for k,v in d['cards'].items():
            c=R['cards'].setdefault(k,{'god':v['god'],'used':0,'won':0}); c['used']+=v['used']; c['won']+=v['won']
        R['first'][0]+=d['first'][0];R['first'][1]+=d['first'][1];R['rounds']+=d['rounds'];R['games']+=d['games'];R['draws']+=d['draws']
    return R
out={}
for name,fs in [('smart',['smart0.json','smart1.json']),('simple',['simple.json'])]:
    R=load(fs); gods=sorted({k.split('|')[0] for k in R['pairs']})
    god={g:[0,0] for g in gods}; mat={}
    for k,(a0,a1,d) in R['pairs'].items():
        a,b=k.split('|'); god[a][0]+=a0; god[a][1]+=a0+a1; god[b][0]+=a1; god[b][1]+=a0+a1
        mat.setdefault(a,{}).setdefault(b,[0,0]); mat.setdefault(b,{}).setdefault(a,[0,0])
        mat[a][b][0]+=a0; mat[a][b][1]+=a0+a1; mat[b][a][0]+=a1; mat[b][a][1]+=a0+a1
    print(f"== {name}: {R['games']} games, draws {R['draws']}, avg rounds {R['rounds']/R['games']:.1f}, first player wins {R['first'][0]/sum(R['first']):.3f}")
    rows=sorted(god.items(),key=lambda x:-x[1][0]/x[1][1])
    for g,(w,n) in rows: print(f"  {g:14s} {w/n:.3f}  ±{1.96*math.sqrt(.25/n):.3f}  n={n}")
    # god-level card impact: card win rate minus its god's win rate
    cards=[]
    for c,v in R['cards'].items():
        if v['used']<60: continue
        gw=god[v['god']][0]/god[v['god']][1]; cards.append((v['won']/v['used']-gw,c,v['god'],v['used']))
    cards.sort()
    print('  weakest cards (win rate when used, vs their god):'); [print(f"    {d:+.3f} {c} ({g}, used {u})") for d,c,g,u in cards[:8]]
    print('  strongest:'); [print(f"    {d:+.3f} {c} ({g}, used {u})") for d,c,g,u in cards[-8:][::-1]]
    out[name]={'god':god,'mat':mat,'cards':R['cards'],'games':R['games'],'first':R['first'],'rounds':R['rounds']/R['games']}
    if name=='smart':
        print('  lopsided matchups (n=80 each):')
        L=[(mat[a][b][0]/mat[a][b][1],a,b) for a in mat for b in mat[a] if a<b]
        L.sort(key=lambda x:-abs(x[0]-.5)); [print(f"    {a} vs {b}: {w:.2f}") for w,a,b in L[:10]]
json.dump(out,open('results.json','w'))
