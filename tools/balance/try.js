// node try.js <god> <tweak> <worker> <workers> <out>
const fs=require('fs');const P=require('/home/claude/balance/engine_try.js');
const D=JSON.parse(fs.readFileSync('/home/claude/jsport/ref/pantheon-v1.1-cards.json','utf8'));const TW=process.argv[3];
if(TW==='amacost'||TW==='amabig')for(const g of D.gods)if(g.god==='Amaterasu')for(const b of g.blessings){if(TW==='amacost'||TW==='amabig'){if(b.name==='Mirror Ward')b.cost=1;if(b.name==='Sacred Regalia')b.cost=2;if(TW==='amabig'&&b.name==='Return from the Cave')b.cost=6}}
P.init(D);
const [god,tweak,wk,WK,out]=process.argv.slice(2);P.SB.SMART={0:true,1:true};
if(tweak==='hec0')P.K.HECATE_SMITE_DMG=0; if(tweak==='ama3')P.K.AMA_CAP=3; if(tweak==='ama4')P.K.AMA_CAP=4;
const names=Object.keys(P.GODS);let w=0,n=0,k=0;
for(const o of names){if(o===god)continue;for(let i=0;i<40;i++)for(const s of [0,1]){k++;if(k%+WK!=+wk)continue;
  const g=s?new P.Game(o,god,7919*k+29):new P.Game(god,o,7919*k+29);g._quiet=true;g.play();n++;if(g.winner===s)w++;}}
fs.writeFileSync(out,JSON.stringify([w,n]));
