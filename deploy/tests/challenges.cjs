'use strict';
const M=require('../src/engine'),D=require('../src/levels'),V=require('../src/voyage'),T=require('../src/trials'),{travel,shoot}=require('./routes.cjs'),assert=require('node:assert/strict');
const secretPaths=['0 lamp0 lamp3 0100000100 note3 note2 note2 note1 note3 00','01 stay 0 @3 00 pot 00000'];
const full=[0,1,2,3,4,5];
function checkGenerated(l,perks=[],who=l.team[0]){
 const s=V.prepare({time:2.81},l,{mode:l.kind,team:l.team,perks,who});
 for(const token of l.steps){
  if(/^[01]$/.test(token))shoot(s,+token);
  else if(token[0]==='@'){const id=+token.slice(1);V.swap(s,id);assert.equal(s.who,id)}
  else V.act(s,token)
 }
 assert(!V.next(s));assert.equal(s.run.fish.length,s.fishRows.length);
 return s
}
if(require.main===module){
 for(let i=0;i<2;i++){
  let l=D.secrets[i];for(let k=0;k<80;k++){
   travel(l.id,k*.187,secretPaths[i],l,full)
  }
  console.log('PASS 隐藏路线 × 80',l.name)
 }
 let cases=0,viaBackup=0;
 const record=(l,perks,who)=>{
  try{checkGenerated(l,perks,who)}catch(e){console.error('seed,stage,team',l.seed,l.stage,l.team,l.steps,l.name);throw e}
  if(l.name==='屋顶散步')viaBackup++;
  cases++;
 };
 for(let i=0;i<366;i++){
  const d=new Date(2028,0,1+i),k=M.dateKey(d),l=T.generate('daily',k);
  assert.deepEqual(l,T.generate('daily',k));record(l)
 }
 console.log('PASS 每日谜题 × 366');
 const seed=M.rand(59731);
 for(let i=0;i<20;i++){
  const key=Math.floor(seed()*8999999),team=T.crewFor(key);
  for(let stage=1;stage<=30;stage++){
   const perks=stage<5?[]:stage<10?['glide']:['glide','slow','steady','light'];
   const l=T.generate('nine',key,stage,team,perks);
   record(l,perks,team[stage%3])
  }
 }
 console.log('PASS 九命路线 × 600');
 for(let i=0;i<200;i++){
  const l=T.generate('climb',i+51,1+(i%17),full);
  record(l,[],i%6)
 }
 console.log('PASS 极限攀登 × 200');
 console.log('Total',cases,'backup',viaBackup)
}
module.exports={secretPaths,checkGenerated}
