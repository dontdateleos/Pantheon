// usage: node sim.js <smart 0|1> <games per ordered pair> <worker> <workers> <out.json>
const fs=require('fs');const P=require('/home/claude/balance/engine_snapshot.js');
P.init(JSON.parse(fs.readFileSync('/home/claude/jsport/ref/pantheon-v1.1-cards.json','utf8')));
const [smart,N,wk,WK,out]=[+process.argv[2],+process.argv[3],+process.argv[4],+process.argv[5],process.argv[6]];
P.SB.SMART={0:!!smart,1:!!smart};
const names=Object.keys(P.GODS);const TR=new WeakMap();
for(const m of ['deploy','cast']){const f=P.Game.prototype[m];P.Game.prototype[m]=function(p,...a){const t=TR.get(this);if(t){const c=m==='deploy'?a[0]:a[1];if(c&&c.name)t[p].add(c.name)}return f.call(this,p,...a)}}
const R={pairs:{},cards:{},first:[0,0],rounds:0,games:0,draws:0,boss:{}};
let k=0;
for(const a of names)for(const b of names){if(a===b)continue;
  for(let i=0;i<N;i++,k++){if(k%WK!==wk)continue;
    const g=new P.Game(a,b,7919*k+13);g._quiet=true;const t=[new Set(),new Set()];TR.set(g,t);g.play();
    const key=a+'|'+b;const r=R.pairs[key]||(R.pairs[key]=[0,0,0]);R.games++;R.rounds+=g.round;
    if(g.winner===null||g.winner===undefined||g.winner<0){r[2]++;R.draws++;continue}
    r[g.winner]++;const fp=g.first;R.first[g.winner===fp?0:1]++;
    const bk=R.boss[g.boss_kind]||(R.boss[g.boss_kind]=[0,0]);bk[1]++;
    for(const p of [0,1])for(const n of t[p]){const c=R.cards[n]||(R.cards[n]={god:p?b:a,used:0,won:0});c.used++;if(g.winner===p)c.won++}
  }}
fs.writeFileSync(out,JSON.stringify(R));
