// 随存档序列化的只有逻辑状态，画面帧和音效不参与判定。
const Voyage=((M,D)=>{
'use strict';
const {clamp,creatures:C,opened,launch,predict,chargePeriod,chargePower}=M;
const clone=data=>JSON.parse(JSON.stringify(data));
const unique=(a,n)=>{if(!a.includes(n))a.push(n)};
const stars=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
const count=save=>save.medals.slice(1,31).reduce((t,n)=>t+stars(n),0);
function initial(){
 return {version:2,high:0,who:0,level:1,medals:Array(32).fill(0),crew:[0],fish:0,chimes:[],tales:[],furniture:[],shown:[],daily:null,
   volume:true,music:false,relaxed:false,tries:0,visits:0,complete:false,story:null,top:0,chain:0,nine:0,theme:false,alpha:false,bonus:0}
}
function restore(a,alpha=false){
 const s=initial();s.alpha=alpha;
 if(!a||![1,2].includes(a.version)||!Array.isArray(a.crew))return s;
 const num=(v,m=9999999)=>Number.isInteger(v)&&v>=0&&v<=m?v:0;
 const list=(v,max)=>Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<max))]:[];
 for(const k of ['music','volume','relaxed'])if(typeof a[k]==='boolean')s[k]=a[k];
 s.fish=num(a.fish);s.furniture=list(a.furniture,8);s.shown=list(a.shown,8).filter(n=>s.furniture.includes(n));
 s.crew=list([0,...a.crew],6);s.who=s.crew.includes(a.who)?a.who:0;
 s.chimes=list(a.chimes,40).slice(0,4);
 if(a.version===1||a.alpha!==alpha)return s;
 s.medals=s.medals.map((m,i)=>i?num(a.medals?.[i],7):0);
 while(s.high<30&&(s.medals[s.high+1]&1))s.high++;
 if(!alpha)for(const c of C)if(c.at<=s.high)unique(s.crew,c.id);
 s.complete=s.high===30;s.level=num(a.level,alpha?30:Math.min(s.high+1,30))||1;
 if(alpha&&!D.alpha.includes(s.level))s.level=1;
 for(const k of ['tries','visits','chain','top','nine','bonus'])s[k]=num(a[k]);
 s.tales=list(a.tales,6);s.theme=!!a.theme&&count(s)>=75;
 if(a.daily&&num(a.daily.key,99999999))s.daily={key:a.daily.key,perfect:num(a.daily.perfect),falls:num(a.daily.falls),time:num(a.daily.time),stars:num(a.daily.stars,7)};
 if(a.story?.id===s.level&&a.story.ver===2)s.story=a.story;
 return s
}
const row=s=>s.rows[s.floor];
const here=s=>row(s).pads[s.pad];
const next=s=>s.rows[s.floor+1];
const flag=(s,k)=>s.board.flags.includes(k);
const tag=(s,k)=>unique(s.board.flags,k);
const active=(s,n)=>s.team.includes(n)&&!s.board.held.includes(n);
const chargeTime=s=>chargePeriod(s.who,s.level.id,s.misses)*(s.soft?1.4:1);
const perk=(s,k)=>s.perks?.includes(k);
const align=s=>C[s.who].weight+(s.board.pot?1:0);
const drift=s=>here(s).ice?row(s).sign*(s.soft?8:16)*M.ease((s.time-s.sinceLand)/1.35):0;
const timeLimit=s=>s.soft?0:s.level.clock||0;
const fragTime=s=>s.soft?0:(here(s).break||0)*(perk(s,'light')?2:1);
function snapshot(s){return {floor:s.floor,pad:s.pad,who:s.who,board:clone(s.board),left:s.left}}
function remember(s){
 s.trail.push(snapshot(s));if(s.trail.length>16)s.trail.shift()
}
function pack(s){
 return {id:s.level.id,ver:2,point:snapshot(s),cp:s.cp,trail:s.trail,run:s.run,started:s.started,misses:s.misses}
}
function restorePoint(s,p){
 s.floor=p.floor;s.pad=p.pad;s.who=p.who;s.board=clone(p.board);
 if(!active(s,s.who))s.who=s.team.find(n=>active(s,n));
 s.left=p.left;s.sinceLand=s.time;
 s.pending=false;s.offset=0;balance(s)
}
function valid(s,p){
 const b=p?.board;
 return p&&Number.isInteger(p.floor)&&p.floor>=0&&p.floor<s.rows.length-1&&Number.isInteger(p.pad)&&s.rows[p.floor]?.pads[p.pad]&&
 s.team.includes(p.who)&&typeof p.left==='number'&&b&&['held','flags','lit','notes'].every(k=>Array.isArray(b[k]))&&
 b.held.every(v=>s.team.includes(v))&&!b.held.includes(p.who)&&b.lit.every(Number.isInteger)&&b.notes.every(Number.isInteger)&&
 (!b.echo||Array.isArray(b.echo.path)&&Number.isInteger(b.echo.from)&&s.rows[b.echo.from]&&b.echo.path.every((v,i)=>Number.isInteger(v)&&s.rows[b.echo.from+i]?.pads[v]))
}
function prepare(s,level,opts={},saved){
 const team=(opts.team||[0]).filter(n=>!level.team||level.team.includes(n));
 if(!team.length)throw Error('无可用伙伴');
 Object.assign(s,{level,rows:D.makeRows(level),floor:0,pad:0,team,who:team.includes(opts.who)?opts.who:team[0],soft:!!opts.soft,
  chapter:level.chapter,mode:opts.mode||'story',perks:opts.perks||[],started:false,misses:0,trail:[],pending:false,
  board:{flags:[],held:[],pot:false,rolled:0,lit:[],notes:[],echo:null},
  run:{jumps:0,falls:0,perfect:0,combo:0,best:0,undos:0,time:0,echoes:0,mistakes:0,swap:0,boost:0,users:[],fish:[],tale:false,bell:false},
  sinceLand:s.time||0,offset:0,left:level.clock||0});
 for(const r of s.rows){
  if(perk(s,'glide')){r.gust=r.wind=0;r.glide=true}
  if(perk(s,'slow')){r.factor=.7;r.rate*=.7}
 }
 s.fishRows=s.rows.filter(r=>r.pads.some(p=>p.fish)).map(r=>r.i);
 s.cp=snapshot(s);
 if(saved&&saved.id===level.id&&valid(s,saved.point)&&valid(s,saved.cp)&&Array.isArray(saved.trail)&&saved.trail.length<=16&&saved.trail.every(t=>valid(s,t))&&saved.run&&Object.keys(s.run).every(k=>Array.isArray(s.run[k])?Array.isArray(saved.run[k])&&saved.run[k].every(Number.isInteger):typeof s.run[k]===typeof saved.run[k])){
  restorePoint(s,saved.point);s.run=clone(saved.run);s.cp=clone(saved.cp);s.trail=clone(saved.trail);
  s.started=!!saved.started;s.misses=Math.max(0,Number(saved.misses)||0)
 }
 return s
}
function balance(s){
 const r=row(s),p=here(s);
 if(!p.scale)return;
 const n=next(s),amount=align(s);
 const diff=(amount-p.scale)*12;
 r.y=r.homeY-diff;n.y=n.homeY+diff;
 if(diff===0)tag(s,'衡');else s.board.flags=s.board.flags.filter(v=>v!=='衡')
}
function swap(s,n){
 if(!active(s,n)||n===s.who)return false;
 s.who=n;if(s.run.jumps)s.run.swap++;balance(s);return true
}
function undo(s){
 if(!s.trail.length)return false;
 const left=s.left;
 restorePoint(s,s.trail.pop());s.left=Math.min(s.left,left);s.run.undos++;s.run.combo=0;return true
}
function resetCheck(s){
 restorePoint(s,s.cp);s.trail=[];s.started=false;
 if(s.level.clock)s.left=Math.max(s.left,s.level.clock*(s.rows.length-1-s.floor)/(s.rows.length-1)+3);
}
function fail(s,reason){
 s.misses++;s.run.falls++;s.run.combo=0;
 if(!s.soft&&s.mode==='story'||reason==='timeout')resetCheck(s);
 else s.sinceLand=s.time;
}
function assisted(s){return s.soft||s.who===5||s.mode==='story'&&s.level.id<=3}
const needs=['橘猫','白兔跳高','麻雀穿风','松鼠补跳','仓鼠钻洞','黑猫探路'];
function blocked(s,p,at=s.time,shutters=true){
 if(p.gate)for(const k of p.gate){
  if(!flag(s,k))return ({一:'沿第一串脚印走',二:'回到第二串脚印',三:'最后一串脚印在另一侧',鼠:'回岔路接团团',松:'回岔路接松果',猫:'回岔路接芝麻',夜:'点亮第二排窗灯',兔:'回岔路接年糕',球:'先把线球推到花上',盆:'让花盆压住花形板',衡:'调好滑轮重量',衣:'回岔路接住衬衫',爪:'留一位伙伴踩爪印',甲:'第一处需要留守',乙:'第二处需要留守',影:'月影和你要分开走',曲:'演奏第一段风铃',奏:'再敲一段风铃',灯:'点亮所有窗灯',星:'先找到星星',羽:'还没接到小麻雀',钥:'回岔路拿钥匙',信:'找到信封'})[k]||'还缺少 '+k
 }
 if(p.need!=null&&p.need!==s.who)return '换'+needs[p.need];
 if(shutters&&!opened(next(s),p,at))return '窗帘合上了';
 return ''
}
function obstacle(s){
 const r=next(s);if(!r)return '';
 const why=r.pads.map(p=>blocked(s,p,s.time,false));
 return why.every(Boolean)?why[0]:''
}
function checkHit(s,j){
 const r=next(s),h=predict(j,r,(s.soft?4:0)+(perk(s,'steady')?6:0));
 if(h.p<0)return h;
 const p=r.pads[h.p],why=blocked(s,p,j.t);
 if(why||p.knot&&!j.boost)return {...h,p:-1,reason:'locked',why:why||'在空中再点一次补跳'};
 return h
}
function preview(s,power){
 const j=launch(s.rows,s.floor,s.pad,s.who,power,s.time,drift(s));
 return {j,hit:checkHit(s,j)}
}
function leave(s){
 s.started=true;s.run.jumps++;unique(s.run.users,s.who)
}
function arrive(s,h){
 remember(s);s.floor++;s.pad=h.p;s.sinceLand=s.time;
 const p=here(s),b=s.board,r=s.run;
 s.offset=h.offset;s.misses=0;
 if(h.perfect){r.perfect++;r.combo++;r.best=Math.max(r.combo,r.best)}else r.combo=0;
 const events=[];
 if((p.fish||s.who===4&&s.fishRows.includes(s.floor))&&!r.fish.includes(s.floor)){r.fish.push(s.floor);events.push('鱼干')}
 if(p.story&&!r.tale){r.tale=true;events.push('故事')}
 if(p.bell&&!r.bell){r.bell=true;events.push('风铃')}
 if(p.trail){tag(s,' 一二三'[p.trail]);events.push('脚印 '+p.trail)}
 if(p.token){tag(s,p.token);events.push({鼠:'找到团团',松:'接到松果',猫:'找到芝麻',兔:'接到年糕',衣:'接住了',羽:'找到啾啾',星:'星星',钥:'钥匙',信:'收到信'}[p.token]||p.token)}
 if(p.release){b.held=[];events.push('会合')}
 b.rolled=0;b.pot=false;b.notes=[];b.lit=p.lamps?[...p.lamps]:[];
 if(p.scale)balance(s);
 if(p.record){b.echo={from:s.floor,len:p.record,path:[s.pad],play:false,ok:true};b.flags=b.flags.filter(k=>k!=='影')}
 const e=b.echo;
 if(e&&s.floor>e.from&&s.floor<=e.from+e.len){
  const d=s.floor-e.from;
  if(!e.play)e.path.push(s.pad);
  else if(p.twin&&e.path[d]===s.pad)e.ok=false;
  if(d===e.len){
   if(e.play){if(e.ok){tag(s,'影');events.push('日月同辉')}else events.push('站重了')}
   else {s.pending=true;r.echoes++}
  }
 }
 if(p.check&&!obstacle(s)&&!p.hold&&!p.scale){
  s.cp=snapshot(s);s.trail=[];events.push('存档')
 }
 return events
}
function rewind(s){
 if(!s.pending)return false;
 const e=s.board.echo;e.play=true;s.pending=false;
 s.floor=e.from;s.pad=e.path[0];s.sinceLand=s.time;s.offset=0;
 s.trail=[];s.cp=snapshot(s);
 return true
}
function act(s,key){
 const p=here(s),b=s.board;
 if(p.push&&['left','right'].includes(key)){
  const delta=key==='left'?-1:1;
  if(Math.abs(b.rolled+delta)>1)return '这一边推到底了';
  if(p.push==='盆'&&s.who!==0)return '让橘猫推重花盆';
  remember(s);b.rolled+=delta;
  if(b.rolled===p.target){tag(s,p.push);return '压板亮了'}
  b.flags=b.flags.filter(v=>v!==p.push);if(b.rolled)s.run.mistakes++;return '再对准小花'
 }
 if(p.scale&&key==='pot'){
  remember(s);b.pot=!b.pot;balance(s);return flag(s,'衡')?'绳结对齐了':'当前 '+align(s)+' 格'
 }
 if(p.hold&&key==='stay'&&!flag(s,p.hold)){
  if(p.mass&&p.mass!==C[s.who].weight)return '需要重量 '+p.mass+' 格的伙伴';
  const n=s.team.find(id=>active(s,id)&&id!==s.who);
  if(n===undefined)return '需要另一位伙伴';
  remember(s);b.held.push(s.who);tag(s,p.hold);
  const old=s.who;swap(s,n);return C[old].name+'留在这里了'
 }
 if(p.lamps&&/^lamp[0-3]$/.test(key)){
  const j=+key.slice(4);if(j>=b.lit.length)return '';
  remember(s);
  b.lit=b.lit.map((v,i)=>Math.abs(i-j)<=1?1-v:v);
  if(b.lit.every(Boolean)){tag(s,p.tokenName||'灯');return '整排灯亮了'}
  b.flags=b.flags.filter(v=>v!==(p.tokenName||'灯'));return ''
 }
 if(p.bells&&/^note[1-3]$/.test(key)&&!flag(s,p.tokenName)){
  const order=p.reverse?[...p.bells].reverse():p.bells;
  const n=+key.at(-1);
  remember(s);
  if(n!==order[b.notes.length]){b.notes=[];s.run.mistakes++;return '走音了，从头再敲'}
  b.notes.push(n);
  if(order.length===b.notes.length){tag(s,p.tokenName);return '旋律合上了'}
 }
 return ''
}
function results(s){
 const [k,n]=s.level.tech,r=s.run;
 const ok={perfect:r.perfect>=n,clean:r.falls===0,max:r.jumps<=n,time:r.time<=n,crew:r.users.length>=n,echoes:r.echoes===n,mistakes:r.mistakes===0,combo:r.best>=n,undo:r.undos+r.falls===0,swap:r.swap<=n,boost:r.boost>=n}[k];
 const full=s.fishRows.every(i=>r.fish.includes(i));
 return 1+(full?2:0)+(ok?4:0)
}
function award(save,s){
 const n=s.level.id,mask=results(s),old=save.medals[n]||0;
 const previous=count(save),unlocks=[];
 save.medals[n]=mask|old;
 const bonus=stars(mask&~old)+(old?0:1);
 save.fish+=bonus;
 const unlock=s.level.guest;
 if(unlock&&!save.crew.includes(unlock)){save.crew.push(unlock);unlocks.push(unlock)}
 if(s.run.tale&&s.level.story!=null)unique(save.tales,s.level.story);
 if(s.run.bell&&save.chimes.length<4)unique(save.chimes,n);
 while(save.high<30&&(save.medals[save.high+1]&1))save.high++;
 save.complete=save.high===30;save.story=null;
 if(!save.alpha)save.level=Math.min(30,save.high+1);
 else save.level=D.alpha[D.alpha.indexOf(n)+1]||1;
 const now=count(save);
 if(now>=75&&previous<75)save.theme=true;
 return {mask,bonus,unlocks,previous,now}
}
return {initial,restore,clone,snapshot,pack,prepare,stars,count,row,here,next,flag,active,align,drift,perk,timeLimit,fragTime,chargeTime,swap,undo,resetCheck,fail,assisted,blocked,obstacle,checkHit,preview,leave,arrive,rewind,act,results,award};
})(...(typeof module!=='undefined'&&module.exports?[require('./engine'),require('./levels')]:[Miao,Streets]));
if(typeof module!=='undefined'&&module.exports)module.exports=Voyage;
