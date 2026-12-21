// 特别挑战不写回主线位置。按日期或局内种子造关，并用实际的蓄力和运动方程验证路线。
const Trials=((M,D,V)=>{
'use strict';
const {creatures:C,rand,clamp}=M;
const perks=[
 ['grace','猫咪的直觉','每个小关首次失误免扣一条命。'],
 ['double','幸运鱼干','此后每五关结算的鱼干加倍。'],
 ['light','轻盈脚步','易碎板的承重时间延长一倍。'],
 ['glide','借风而行','全员免受横风，上升气流更有力。'],
 ['life','九命传说','立即恢复一条命，最多九条。'],
 ['steady','熟练猎手','落脚和精准判定范围各增加六格。'],
 ['slow','时间慢一点','移动窗台和风向变化减速三成。'],
 ['boost','空中奇迹','每小关可让任一伙伴额外补跳一次。']
];
function offers(run){
 const r=rand(run.seed+run.stage*31427);
 const pool=perks.filter(p=>p[0]==='life'?run.lives<9:!run.perks.includes(p[0]));
 const options=[];
 while(pool.length&&options.length<3)options.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
 if(options.length<3)options.push(['snack','晒干的小鱼','带两条鱼干回家，立即入账。']);
 if(options.length<3)options.push(['shield','一片落叶','本局接下来的一次失误免扣生命。']);
 if(options.length<3)options.push(['lucky','风的回信','得到四次精准计数，再精准一次就能补命。']);
 return options
}
function crewFor(seed){
 const r=rand(seed^0x6935bd3),ids=[0,1,2,3,4,5];
 for(let i=5;i>=1;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 return ids.slice(0,3)
}
function litFrom(seq,size){
 const lights=Array(size).fill(1);
 for(const n of seq)for(let i=0;i<size;i++)if(Math.abs(i-n)<=1)lights[i]=1-lights[i];
 return lights
}
function route(kind,seed,stage,team,attempt=0){
 const r=rand((seed^Math.imul(151661,stage)+Math.imul(2731,attempt))>>>0);
 const pick=a=>a[Math.floor(r()*a.length)];
 const dice=(n,m)=>n+Math.floor(r()*(m-n+1));
 const daily=kind==='daily',climb=kind==='climb';
 const tier=clamp(daily?.48:(stage-1)/(climb?9:24));
 const length=climb?10:daily?8:4+(stage>4?1:0)+(stage>13?1:0);
 const chapter=daily?seed%6:Math.floor((stage-1)/(climb?1:5))%6;
 const rows=[],steps=[],id=climb?13+stage:daily?16:12+stage;
 let name='风里的木板',goal='一路向上，别掉下去';
 let clues=['看准窗台的摆动再松手。','反向风要多蓄一点力，顺风少蓄一点。','可以让麻雀避开横风，或用黑猫看清轨迹。'];
 for(let i=0;i<length;i++){
  const narrow=dice(92,114)-Math.round(27*tier),edge=pick([dice(66,85),dice(105,122),dice(137,154)]);
  const p={skin:pick([0,0,1,2,3,5])};
  const type=dice(0,9);
  if(type<2||i===1&&climb){p.amp=dice(17,31)+Math.round(10*tier);p.skin=1}
  if(type===3||i===3&&climb)p.gust=dice(91,138)+Math.round(28*tier);
  else if(type===4&&stage>1){p.ice=true;p.skin=4}
  else if(type===5&&i<length-1&&stage>=2){p.break=4.1-1.6*tier;p.skin=1}
  else if(type===6&&stage>1)p.shutter=3.5-.9*tier;
  else if(type===7)p.wind=pick([-1,1])*dice(78,117);
  else if(type===8)p.air=true;
  if(climb&&stage>2&&i%3===2)p.wind=pick([-132,144]);
  rows.push([p.amp&&edge<95?97:edge,dice(105,159),narrow,p]);
  steps.push('0')
 }
 if(climb){rows[length-1]=[74,130,111,{skin:3}]}
 else{
  rows[length-1]=[dice(64,112),dice(113,155),118,{skin:3,end:true}];
  // 同一模板里随机化谜面、角色、物理参数和路线。支路永远存在汇合点。
  const u=1,nearpad={fish:true,w:84,skin:1};
  const mix=(Math.imul(seed,0x45d9f3b)>>>0)+stage*5+attempt;
  const kindNo=mix%8;
  const w=pick([0,1]);
  rows[0]=[dice(65,74),dice(110,142),98,{fish:w===0},w?nearpad:{skin:1}];steps[0]=String(w);
  const gate=k=>{rows[u+1]=[dice(88,135),dice(122,149),103,{gate:k,skin:3}]};
  const blank={skin:1};
  rows[1]=[112,138,139,blank];
  if(kindNo===0||kindNo===5){
   const size=kindNo===5?4:3;
   const seq=pick(size===4?[[0,2],[0,3],[1,2],[1,3],[0,1,2]]:[[0],[2],[0,1],[0,2],[1,2]]);
   const lamps=litFrom(seq,size);
   Object.assign(blank,{lamps});gate('灯');
   steps[u]+=' '+seq.map(i=>'lamp'+i).join(' ');
   name='点亮整排窗';goal='把相邻的窗灯全部点亮';
   clues=['从最靠边的一盏灯想起。','每次只影响自己和紧邻的左右两盏。','落在灯台后，按 '+seq.map(i=>i+1).join('、')+'，所有灯就会亮。']
  }else if(kindNo===1){
   const target=pick([-1,1]),isPot=team.includes(0)&&r()>.5;
   const item=isPot?'盆':'球';
   rows[u]=[117,137,176,{skin:1,push:item,target}];gate(item);
   steps[u]+=(isPot?' @0':'')+(target<0?' left':' right');
   name='风吹来的小礼物';goal='让'+(isPot?'花盆':'线球')+'压住小花';
   clues=['花形压板会让上面的窗户打开。',isPot?'花盆得让橘猫来推。':'把球往小花所在的方向推。',(isPot?'选橘猫，':'')+'向'+(target<0?'左':'右')+'推一次，再出发。']
  }else if(kindNo===2){
   const need=pick(team),extra=pick([0,1]),scale=C[need].weight+extra;
   rows[u]=[96,135,126,{skin:1,scale}];rows[u+1]=[86,117,109,{skin:1,pan:true,gate:'衡'}];
   steps[u]+=' @'+need+(extra?' pot':'');name='花篮有多重';goal='把滑轮调到 '+scale+' 格';
   clues=['换一只伙伴，绳结就会移动。','一盆花重一格。',C[need].kind+(extra?'加上花盆':'单独站上去')+'就能对齐。']
  }else if(kindNo===3){
   const notes=Array.from({length:daily?4:3},()=>dice(1,3)),reverse=r()>.53;
   Object.assign(blank,{bells:notes,tokenName:'曲',reverse});gate('曲');
   const song=reverse?[...notes].reverse():notes;
   steps[u]+=' '+song.map(i=>'note'+i).join(' ');
   name='窗前奏鸣曲';goal=reverse?'从最后一声开始，倒着敲':'跟着风铃敲出旋律';
   clues=['点听旋律，记住亮起的次序。',reverse?'从最后一声开始倒着敲。':'听完后照顺序演奏。','按 '+song.join('、')+' 的顺序敲风铃。']
  }else if(kindNo===4){
   const need=pick(team);
   Object.assign(blank,{hold:'爪',mass:C[need].weight});gate('爪');rows[u+1][3].release=true;
   steps[u]+=' @'+need+' stay';name='等你一起走';goal='安排一位伙伴留守';
   clues=['看看爪印旁的数字。','选同样重量的伙伴，点留守。','让'+C[need].kind+'留守，另一位伙伴跳到下一扇窗。']
  }else if(kindNo===6){
   blank.record=1;
   rows[2]=[67,132,99,{twin:true,fish:true},{twin:true,fish:true}];
   rows[3]=[93,128,107,{gate:'影',skin:3,end:length===4}];
   steps[2]='1 0';name='月下两条路';goal='让月影和你分开走';
   clues=['蓝环会记住下一步。','第一次和第二次选不同的路。','第 3 跳短跳。回到蓝环后长跳到外侧。']
  }else{
   const id=pick(team),bear=id===0?'带橘猫回家':'用'+C[id].kind+'打开窗口';
   Object.assign(blank,{need:id,knot:id===3,moon:id===5,fish:true});
   steps[1]='@'+id+' 0';name='你的拿手好戏';goal=bear;
   clues=['看第二扇窗上的名字。','站稳后换人，再开始蓄力。','第 2 跳用'+C[id].kind+(id===3?'，起跳后再点一次补跳。':'跳上标记的窗。')]
  }
  if(daily){
   rows[4]=[67,131,94,{wind:pick([-107,94])},nearpad];steps[4]='1';
   rows[5]=[115,128,103,{skin:2,check:true}];
   rows[6]=[89,152,97,{skin:1,amp:dice(21,37),fish:true}];
   clues[2]+=' 鱼干在第一处'+(w?'短台':'远窗')+'、途中有鱼干标记的吊台和最后一块移动木板上。'
  }else if(length>4)rows[length-1][3].fish=true;
 }
 const tech=pick([['clean',0],['perfect',Math.floor(length/2)],['combo',2]]);
 return {id,name,goal,tech,clues,rows,chapter,steps:steps.join(' ').split(' '),kind,seed,stage,team}
}
// 用单条可行解筛选生成的关卡，不提前把路线标给玩家。
function certify(level,perks=[]){
 const s=V.prepare({time:0},level,{team:level.team,mode:level.kind,perks});
 for(const token of level.steps){
  if(token.startsWith('@')){const n=+token.slice(1);if(!V.active(s,n))return false;V.swap(s,n);continue}
  if(!/^[01]$/.test(token)){V.act(s,token);continue}
  const p=+token,next=V.next(s),pad=next?.pads[p];if(!pad||V.blocked(s,pad,s.time,false))return false;
  let start=s.time,ok=false;
  for(let i=0;i<14&&!ok;i++){
   const t=start+.86+i*.2;
   if(V.fragTime(s)&&t-start>V.fragTime(s))break;
   s.time=t;
   const power=M.targetPower(s.rows,s.floor,s.pad,s.who,t,p,V.drift(s));
   let {j,hit}=V.preview(s,power);
   if(pad.knot)for(let d=.09;d<.61;d+=.02){
    const jump=M.boost(j,d,next),h=V.checkHit(s,jump);
    if(h.p===p){j=jump;hit=h;break}
   }
   if(hit.p!==p)continue;
   s.time=j.t+hit.duration;V.leave(s);V.arrive(s,hit);V.rewind(s);s.time+=.37;ok=true
  }
  if(!ok)return false
 }
 return !V.next(s)&&s.fishRows.every(i=>s.run.fish.includes(i))
}
function generate(kind,seed,stage=1,team=crewFor(seed),perks=[]){
 for(let attempt=0;attempt<12;attempt++){
  const level=route(kind,seed,stage,team,attempt);
  if(certify(level,perks))return level
 }
 const level=route(kind,seed,stage,team,0);
 level.rows=Array.from({length:kind==='climb'?10:5},(_,i)=>[i%2?74:128,121,116,{skin:i%2,fish:i===1,end:kind!=='climb'&&i===4}]);
 level.steps=level.rows.map(()=>'0');level.name='屋顶散步';level.goal='跳上每一扇窗，稳稳落地';
 level.clues=['观察目标位置。','远处多蓄力，近处少蓄力。','起跳时把握一长一短的节奏。'];
 if(!certify(level,perks))throw Error('路线生成失败');
 return level
}
return {perks,offers,crewFor,generate,certify,route};
})(...(typeof module!=='undefined'&&module.exports?[require('./engine'),require('./levels'),require('./voyage')]:[Miao,Streets,Voyage]));
if(typeof module!=='undefined'&&module.exports)module.exports=Trials;
