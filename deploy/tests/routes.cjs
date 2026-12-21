'use strict';
const M=require('../src/engine'),D=require('../src/levels'),V=require('../src/voyage'),assert=require('node:assert/strict');
const P={
 4:'0100 @1 00',6:'001000',7:'0010000',8:'00 @2 00010',9:'00010000',
 11:'001 @4 00000',12:'01000000',13:'010 @1 001 @2 000',14:'0 @3 00100000',15:'01000 @4 10100',
 17:'00 stay 01 @2 stay 0000',18:'00 right 000 @1 0100',19:'00 lamp0 0010000',20:'00 lamp0 lamp2 0100 lamp0 lamp3 0 @1 000',
 21:'0 @5 00 @3 00 @5 010',22:'0 @2 000 @5 00100',
 24:'0010000010 @5 000',25:'00 lamp0 0100000 @5 0100',
 26:'010 @3 000000 @2 00',27:'00000 @3 0010000',
 29:'00 stay @2 000 @4 0100 @1 00 lamp1 000',
 30:'0 left @1 0 @2 0 @4 0 @0 0 stay @3 0 @5 0010000 note3 note2 note1 10',
 1:'000', 2:'10000',3:'01000',5:'010 left 0000',10:'100 pot 0100',16:'01 stay 00 @2 100',23:'001000000',28:'00 note1 note3 note2 0010 note2 note3 note1 note2 000'
};
function shoot(s,target,elapsed=0){
 const b=V.next(s),p=b.pads[target],per=V.chargeTime(s),beg=s.time;
 assert(p,'目标不存在');
 let best=null;
 for(let wait=0;wait<3.9;wait+=.12){
  let t=beg+wait+per*.52;
  for(let k=0;k<12;k++){
   const power=M.targetPower(s.rows,s.floor,s.pad,s.who,t,target,V.drift({...s,time:t}));
   t=beg+wait+per*power
  }
  s.time=t;
  let {j,hit:h}=V.preview(s,M.chargePower(t-beg-wait,per));
  if(p.knot){
   for(let boost=.06;boost<.67;boost+=.005){
    const bj=M.boost(j,boost,b),hh=V.checkHit(s,bj);
    if(hh.p===target&&hh.perfect){j=bj;h=hh;break}
   }
  }
  if(h.p===target&&(!best||Math.abs(h.offset)<Math.abs(best.h.offset)))best={h,j,wait,t};
  if(h.p===target&&h.perfect)break
 }
 if(!best)throw Error('关 '+s.level.id+' 第 '+b.i+' 跳去 '+target+' 失败 '+V.blocked(s,p)+' '+s.who+' '+JSON.stringify(p));
 const {h,j,t}=best;
 assert(!V.fragTime(s)||t-s.sinceLand<=V.fragTime(s),'碎木板超时');
 if(j.boost)s.run.boost++;
 s.time=t;V.leave(s);s.time=j.t+h.duration;
 V.arrive(s,h);s.time+=.37;
 if(V.rewind(s))s.time+=.42;
 s.run.time+=s.time-beg;
 if(V.timeLimit(s)){s.left-=s.time-beg;assert(s.left>0,'超时')}
 return best
}
function commands(code){return code.split(' ').flatMap(v=>/^[01]+$/.test(v)?[...v]:[v])}
function travel(id,t=0,code=P[id],level=D.L[id],team=D.available(id),who=0){
 const s=V.prepare({time:t},level,{team,who});
 for(const token of commands(code)){
  if(/^[01]$/.test(token))shoot(s,+token);
  else if(token.startsWith('@')){let n=+token.slice(1);assert(V.active(s,n));V.swap(s,n)}
  else V.act(s,token)
 }
 assert(!V.next(s),'未结束 '+id+' '+s.floor);
 assert.equal(V.results(s),7,'未三星 '+id+' '+JSON.stringify(s.run));
 return s
}
if(require.main===module){
 for(const id of Object.keys(P)){
  const s=travel(+id);
  for(let i=1;i<80;i++)travel(+id,i*.243);
  console.log(id,s.level.name,'三星',s.run.jumps,s.run.time.toFixed(2))
 }
}
module.exports={travel,shoot,commands,P};
