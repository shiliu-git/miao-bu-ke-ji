(async function(){
'use strict';
const $=id=>document.getElementById(id);
const {ease,mod,mix,clamp,creatures:C,chapters,padX,boost,position,chargePower,dateKey,furn}=Miao;
const ART={}, names=['brand','nap','sky','dusk','night','walls','crew1','crew2','room','garden','props','ledge'];
const game=$('paint');
let ready=0;
try{
 await Promise.all(names.map(async key=>{
  const img=new Image();img.src=window.PACK?.[key]||'assets/'+key+'.webp';
  await img.decode();ART[key]=img;
  $('progress').textContent='正在打开窗户　'+(++ready)+' / '+names.length;
 }))
}catch(err){
 $('progress').textContent='画面未能加载，请用新版浏览器打开完整的游戏文件。';
 console.error(err);return
}
const art=createArt(game,ART);
const ALPHA=false;
const V=Voyage,D=Streets;
const key=ALPHA?'miaobukeji.street.alpha2':'miaobukeji.street.v2';
let stored=null,storageOK=true;
try{stored=JSON.parse(localStorage.getItem(key)||'null')}catch{storageOK=false}
const save=V.restore(stored,ALPHA),snd=soundBox(save);
let modal='',view='game',timer=0,activeInput=null,lastStamp=0,seen=new Set(),returnTo='',unread=false,lastCue='',homeTime=0,frameId=0;
let lastWin=null,imported=null,helpLevel=0,playingTune=0,toolsKey='',mapPage=0;
const s={save,phase:'idle',time:0,wallTime:0,since:0,misses:0,fx:[],hit:null,preview:null,camera:0,chapter:0,skyFrom:0,skySince:-10,pet:-1,petStart:0};
function write(){
 try{localStorage.setItem(key,JSON.stringify(save));storageOK=true}
 catch{storageOK=false}
}
function persist(){
 if(s.mode==='story'&&V.next(s)&&!s.pending){save.story=V.pack(s);save.level=s.level.id}
 write()
}
save.visits++;

const paths={
 photo:'<rect x="2" y="6" width="20" height="15" rx="4"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="9" rx="2.4" ry="3.3" transform="rotate(-23 4 9)"/><ellipse cx="9" cy="5.3" rx="2.5" ry="3.3"/><ellipse cx="15.4" cy="5.4" rx="2.5" ry="3.3"/><ellipse cx="20.2" cy="9.6" rx="2.3" ry="3.2" transform="rotate(23 20 10)"/><path d="M4 17Q5 13 9 11Q12 8 15.5 11Q22 15 19.4 20Q18 22.5 14 21Q12 20 9 21Q3 22 4 17"/></g>',
 sun:'<circle cx="12" cy="12" r="4" fill="#f6bd4a"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17 17l2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path fill="#f6c75c" d="M20.5 14a9 9 0 0 1-10-11 9.1 9.1 0 1 0 10 11Z"/>',
 rain:'<path d="M6 15a4.5 4.5 0 0 1 1-9 6 6 0 0 1 11 3 3.6 3.6 0 0 1 0 7H6m1 3-1 2m7-2-1 2m7-2-1 2"/>',
 wind:'<path d="M3 8h9a3 3 0 1 0-3-3M3 12h15a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3"/>',
 pause:'<path stroke-width="4.6" d="M8 5v14M16 5v14"/>',
 play:'<path fill="currentColor" d="M7 4v16l13-8z"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 sound:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 8q4 4 0 8M19 5q6 7 0 14"/>',
 mute:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="m16 9 6 6m0-6-6 6"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 back:'<path d="m15 5-7 7 7 7"/>',
 house:'<path d="m2 11 10-9 10 9M5 9v11h5v-6h4v6h5V9"/>',
 star:'<path fill="#ffcf6b" d="m12 2 3 6.5 7 .8-5.3 5.1 1.5 7L12 18l-6.2 3.4 1.5-7L2 9.3l7-.8z"/>',
 touch:'<path d="M8.5 13V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 3 1v1a2 2 0 0 1 3 1v1a2 2 0 0 1 3 1v2c0 4-3 6-6 6h-3c-3 0-4-2-6-4l-3-4a2 2 0 0 1 3-2l2 2ZM4 7a6 6 0 0 1 11-4"/>',
 arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
 leaf:'<path d="M5 19C-1 5 13 7 20 3c1 14-5 19-15 16Zm-2 3 12-11"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const artId=(n,face=false)=>art.icon(...art.spriteFor(n),'',face);
const fish=()=>art.icon('garden',8,'fishart');
const picture=(k,num)=>'<i data-art="'+k+'-'+num+'"></i>';
const critter=n=>picture(...art.spriteFor(n));
const fmt=n=>String(n).padStart(2,'0');
const button=(id,txt,cl='act')=>'<button class="'+cl+'" data-action="'+id+'">'+txt+'</button>';
const green=(id,txt)=>button(id,txt,'act positive');
const entry=(id,txt,sub='')=>button(id,'<span>'+txt+'</span>'+(sub?'<small>'+sub+'</small>':icon('next')),'entry');
function showArt(){
 $('sheetContent').querySelectorAll('[data-art]').forEach(i=>{const [name,id]=i.dataset.art.split('-');i.replaceWith(art.icon(name,Number(id)))})
}
function notice(str,ms=2100){
 clearTimeout(timer);$('note').textContent=str;$('note').hidden=false;
 timer=setTimeout(()=>$('note').hidden=true,ms)
}
function hideNote(){clearTimeout(timer);$('note').hidden=true}
function cue(str='',hit=false){
 const k=str+hit;if(k===lastCue)return;
 lastCue=k;
 $('cue').innerHTML=str;
 $('cue').className=hit?'hit':''
}
$('brand').src=ART.brand.src;
$('house').firstElementChild.append(art.icon('garden',9));
$('book').firstElementChild.append(art.icon('garden',10));
$('pause').innerHTML=icon('pause');
$('close').innerHTML=icon('close');
$('back').innerHTML=icon('back')+'继续冒险';
$('decor').innerHTML=icon('house')+'布置小屋';
$('photo').innerHTML=icon('photo')+'合影';
$('homeFriends').innerHTML=icon('paw')+'伙伴图鉴';
function showMoney(){
 $('purse').replaceChildren(fish(),document.createTextNode(String(save.fish)));
 $('purse').setAttribute('aria-label','小鱼干 '+save.fish+'，打开家具铺');
 $('roomMoney').replaceChildren(fish(),document.createTextNode(String(save.fish)))
}
paths.undo='<path d="M4 11h10a6 6 0 1 1 0 12H9M4 11l6-6m-6 6 6 6" transform="translate(0 -2)"/>';
paths.tip='<path d="M9 18h6m-5 3h4M9 15c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7zM12 12V8"/>';
$('undo').innerHTML=icon('undo');
$('tip').innerHTML=icon('tip')+'提示';
const byId=id=>D.L[id];
const isMain=()=>s.mode==='story';
const loan=n=>s.team.includes(n)&&!save.crew.includes(n);
const here=()=>V.here(s),next=()=>V.next(s);
const readyToPlay=()=>s.phase==='idle'&&!modal&&view==='game';
function hud(){
 const id=s.level.id,weather=chapters[s.chapter][1];
 const label=isMain()?fmt(id)+' · '+s.level.name:modeLabel();
 $('place').innerHTML=icon(['sun','wind','rain','sun','moon','sun'][s.chapter])+'<span>'+label+'</span>'+icon('next');
 $('place').setAttribute('aria-label',label+'，'+weather+'，关卡地图');
 $('sound').innerHTML=icon(save.volume?'sound':'mute');
 $('sound').setAttribute('aria-pressed',String(save.volume));
 $('sound').setAttribute('aria-label',save.volume?'关闭音效':'开启音效');
 $('task').innerHTML=icon('star')+(s.mode==='climb'?'纪录 '+save.top:'目标 '+s.floor+'/'+(s.rows.length-1));
 $('undo').hidden=!s.trail.length||!next()||s.mode==='climb'||s.mode==='nine';
 showMoney();
 const team=[s.who];
 const prefer=next()?.pads.map(p=>p.need).filter(n=>n!=null)||[];
 for(const n of [...prefer,...[...s.team].reverse(),0,1,2,3,4,5])if(!team.includes(n))team.push(n);
 $('faces').replaceChildren();
 for(const n of team.slice(0,3)){
  const b=document.createElement('button'),locked=!V.active(s,n);
  b.className='portrait'+(n===s.who?' sel':'')+(locked?' locked':'');
  b.setAttribute('aria-label',C[n].kind+'，'+(s.board.held.includes(n)?'留守中':locked?C[n].unlock:C[n].skill));
  b.setAttribute('aria-pressed',String(n===s.who));b.append(artId(n,true));
  if(locked)b.insertAdjacentHTML('beforeend','<span class="lock">'+icon(s.board.held.includes(n)?'paw':'lock')+'</span>');
  b.onclick=()=>{if(!readyToPlay())return;activate();if(locked||n===s.who)profile(n,'');else select(n)};
  $('faces').append(b)
 }
 $('trait').textContent=here().scale?C[s.who].kind+' · 重 '+C[s.who].weight+' 格':C[s.who].kind+' · '+C[s.who].skill;
 $('houseName').textContent=(save.theme?'暮色小屋':'向阳小屋')+(V.count(save)>=75?'　↔':'');
 $('residents').textContent=save.crew.length+' 位住客 · '+save.shown.length+' 件摆设 · '+save.chimes.length+' 只风铃';
 const mb=$('book');mb.querySelector('b')?.remove();
 if(unread)mb.append(document.createElement('b'));
 contextual();meters()
}
function activate(){snd.enable()}
function interactive(){return !modal&&s.phase==='idle'}
function meters(){
 const r=next(),wind=r?Miao.windAt(r,s.time):0;
 const label=(r?.gust||wind)?(Math.abs(wind)<15?'风停':wind>0?'风向 →':'← 风向'):'';
 if($('wind').textContent!==label){$('wind').textContent=label;$('wind').hidden=!label}
 const remaining=V.fragTime(s),left=remaining-(s.time-s.sinceLand);
 let msg=V.timeLimit(s)?'剩 '+Math.ceil(s.left)+' 秒':s.mode==='nine'||s.mode==='climb'?runLabel():'';
 if(remaining&&s.phase!=='jump')msg='木板 '+Math.max(0,left).toFixed(1)+' 秒';
 if($('status').textContent!==msg){$('status').textContent=msg;$('status').hidden=!msg}
 $('status').classList.toggle('alert',!!remaining||!!V.timeLimit(s)&&s.left<8)
}
function contextual(){
 const p=here(),b=s.board;
 let tools='';
 const ctrl=(k,label,on=false)=>button(k,label,'knob'+(on?' on':''));
 if(p.push&&!V.flag(s,p.push))tools=ctrl('left','← 往左推')+ctrl('right','往右推 →');
 if(p.scale)tools=ctrl('pot',b.pot?'搬下花盆 −1':'搬上花盆 +1',b.pot);
 if(p.hold&&!V.flag(s,p.hold))tools=ctrl('stay','让'+C[s.who].name+'留守');
 if(p.bells&&!V.flag(s,p.tokenName))tools=ctrl('hear','听旋律')+[1,2,3].map(n=>ctrl('note'+n,['','①','②','③'][n])).join('');
 if(p.lamps&&!V.flag(s,p.tokenName||'灯'))tools=b.lit.map((lit,i)=>ctrl('lamp'+i,(i+1)+' '+(lit?'亮':'暗'),lit)).join('');
 if(b.echo?.play&&!b.echo.ok&&V.obstacle(s))tools=ctrl('again','重走这一段');
 if(!next())tools='';
 if(toolsKey!==tools){toolsKey=tools;$('tools').innerHTML=tools}
 $('tools').hidden=!tools;
 $('gameUI').classList.toggle('puzzle',!!tools)
}
function inputHint(){
 const r=next(),p=here(),e=s.board.echo;
 if(!r){cue('已到家 · 轻点查看');return}
 if(s.phase==='charge'){
  if(V.assisted(s)){
   const h=s.hit;
   cue(h.p>=0?(h.perfect?'正中间，松手！':h.p?'松手，上吊台':'松手，跳！'):h.why||(h.reason==='far'?'稍等，力度会回落':'再蓄一点力'),h.p>=0)
  }else cue(r.pads[0].shutter?(Miao.opened(r,r.pads[0],s.time)?'窗开了':'等窗帘打开'):r.pads[0].knot?'松手后再点一次':'');
  return
 }
 if(s.phase==='jump'){cue(canBoost()?'再点一下，向前补跳':'');return}
 if(s.phase!=='idle')return;
 if(p.push&&!V.flag(s,p.push)){cue(p.push==='盆'&&s.who!==0?'橘猫能推重花盆':'把'+(p.push==='球'?'毛线球':'花盆')+'推到小花上');return}
 if(p.scale){cue('重量 '+V.align(s)+' / '+p.scale+' 格 · '+(V.flag(s,'衡')?'对齐了，起跳吧':'换伙伴或搬花盆'),V.flag(s,'衡'));return}
 if(p.hold&&!V.flag(s,p.hold)){cue(p.mass?'让 '+p.mass+' 格重的伙伴留守':'需要一位伙伴留在爪印上');return}
 if(p.bells&&!V.flag(s,p.tokenName)){cue((p.reverse?'倒序敲响':'按顺序敲')+'　'+(s.board.notes.join(' · ')||'听听风铃'));return}
 if(p.lamps&&!V.flag(s,p.tokenName||'灯')){cue('按一盏灯，左右也会一起变');return}
 const why=V.obstacle(s);
 if(why){cue(why+(why.startsWith('回岔路')?' · 点撤销':''));return}
 if(s.misses&&s.failHint){cue(s.failHint);return}
 if(e&&s.floor<e.from+e.len){cue(!e.play?'月光正在记住你的脚步':r.pads[0].twin?'和影子分开走':'再跳一步，等月影跟上');return}
 if(s.mode==='climb'){cue(s.floor?journey.combo>=2?'连续精准 × '+journey.combo:'':'尽力跳高，掉落即结束');return}
 if(s.floor===0){
  if(s.level.id===1&&isMain())cue(icon('touch')+'按住蓄力，松开跳跃');
  else cue(s.level.goal);return
 }
 if(r.pads.some(a=>a.guest!=null)){cue('去有伙伴的窗台接它');return}
 if(r.pads.some(a=>a.token==='衣')){cue('短跳，接住蓝衬衫');return}
 if(r.pads[0].shutter){cue('窗帘打开时松手');return}
 if(r.pads[0].knot){cue('用松鼠，起跳后再点一次');return}
 if(r.h<0){cue('看下方，轻跳到低处');return}
 if(r.pads[0].break){cue('木板会塌，落地后快跳');return}
 if(r.pads[0].ice){cue('留心脚下打滑');return}
 if(p.air||[2,5].includes(p.skin)){cue(p.air?'借上升气流，少蓄点力':'雨棚有弹力，轻一点跳');return}
 if(s.level.id===1){cue(s.floor===1?'窗台亮起时松手':'到小木屋去');return}
 if(r.pads.length>1){cue('短跳到吊台，长跳去窗台');return}
 if(!V.assisted(s)&&s.level.id===5&&s.floor===1){cue('看蓄力条，自己判断距离');return}
 if(r.pads[0].swing||r.pads[0].lift){cue(r.pads[0].swing?'看准晾衣板回摆的时机':'落地前，花篮还会升降');return}
 if(r.pads[0].amp){cue('提前判断移动的落点');return}
 if(s.run.combo>=2){cue(icon('star')+'连续精准 × '+s.run.combo);return}
 cue('')
}
function burst(x,y,text=''){
 for(let i=0;i<12;i++)s.fx.push({x,y,start:s.time,life:.42+Math.random()*.27,dx:Math.cos(i*2.4)*(26+Math.random()*29),dy:22+Math.random()*78,gravity:60,color:['#fff79f','#ffc94a','#fff9e8'][i%3]});
 if(text)s.fx.push({text,x:clamp(x,65,355),y:y+52,start:s.time,life:.88,dx:0,dy:47,gravity:0})
}
function cancel(){
 activeInput=null;
 if(s.phase==='charge'){s.phase='idle';s.since=s.time;s.hit=null;s.preview=null;inputHint()}
}
function start(level,opts={},data){
 const current=s.chapter;
 cancel();V.prepare(s,level,opts,data);
 s.skyFrom=current;s.skySince=s.time-1;
 s.phase='idle';s.since=s.time;s.jump=null;s.failHint='';s.hit=null;s.preview=null;s.fx=[];
 s.camera=V.row(s).y;helpLevel=0;playingTune++;
 $('gameUI').hidden=false;$('roomUI').hidden=true;view='game';
 hud();dismiss();persist()
}
function openLevel(n,data=null){
 if(!canOpen(n))return;
 const team=ALPHA?[...new Set([...save.crew,...D.available(n)])]:save.crew;
 start(byId(n),{team,who:save.who,soft:save.relaxed},data)
}
function canOpen(n){
 return !!D.L[n]&&(ALPHA?D.alpha.includes(n):n<=save.high+1&&n<=30)
}
function story(){journey=null;openLevel(save.level,save.story)}
function select(n){
 if(!next()||s.phase!=='idle'||!V.active(s,n)){notice('现在不能换这位伙伴');return}
 V.swap(s,n);
 if(save.crew.includes(n)&&isMain())save.who=n;
 if(view==='home')leaveHome();else dismiss();
 changed();snd.play('swap',n);
 notice(C[n].name+' · '+C[n].skill,1100)
}
function changed(flash=true){
 s.failHint='';s.camera=V.row(s).y;s.since=s.time;
 if(flash)burst(padX(V.row(s),s.pad,s.time),V.row(s).y+23);
 hud();inputHint();persist();paint()
}
function reverse(){
 if(!readyToPlay()||s.mode==='climb'||s.mode==='nine')return;
 playingTune++;
 if(V.undo(s)){changed();snd.play('swap');notice('回到上一步',800)}
}
function perform(id){
 if(!readyToPlay())return;
 const p=here();playingTune++;
 if(id==='hear'&&p.bells){
  const token=playingTune;
  p.bells.forEach((n,i)=>setTimeout(()=>{
   if(token!==playingTune||modal||here()!==p||view!=='game'||s.phase!=='idle')return;
   const node=$('tools').querySelector('[data-action="note'+n+'"]');
   node?.classList.add('ring');snd.play('note',n);setTimeout(()=>node?.classList.remove('ring'),440)
  },80+i*665));return
 }
 if(id==='again'){V.resetCheck(s);s.run.undos++;changed();return}
 const msg=V.act(s,id);
 if(id.startsWith('note'))snd.play('note',+id.at(-1));
 else snd.play(msg&&(!V.obstacle(s))?'good':'click');
 changed(false);if(msg)notice(msg,1200)
}
function canBoost(){return (s.who===3||V.perk(s,'boost')&&!s.run.boost)&&s.jump&&!s.jump.boost}
function attempt(input){
 activate();
 if(modal||view!=='game'||activeInput!==null)return;
 if(s.phase==='jump'&&canBoost()){
  const d=s.time-s.jump.t;
  if(d<.05||d>.92)return;
  const b=next();s.jump=boost(s.jump,d,b);s.landing=V.checkHit(s,s.jump);s.run.boost++;snd.play('boost');
  burst(s.jump.x,s.jump.y);inputHint();return
 }
 if(s.phase!=='idle')return;
 if(!next()){finish();return}
 const blocked=V.obstacle(s);
 if(blocked){notice(blocked+'，点「提示」看线索',1700);return}
 hideNote();playingTune++;activeInput=input;s.started=true;
 s.phase='charge';s.since=s.time;snd.play('charge');calculate()
}
function calculate(){
 s.power=chargePower(s.time-s.since,V.chargeTime(s));
 const {j,hit}=V.preview(s,s.power),old=s.hit?.p??-1;
 s.preview=j;s.hit=hit;
 if(V.assisted(s)&&old<0&&hit.p>=0)snd.play('aim');inputHint()
}
function release(input){
 if(input!==activeInput||s.phase!=='charge')return;
 activeInput=null;
 s.phase='jump';s.since=s.time;s.jump=s.preview;s.landing=s.hit;
 s.preview=null;s.hit=null;
 V.leave(s);save.tries++;
 snd.play('jump',s.who);inputHint()
}
function miss(reason=s.landing?.reason){
 cancel();snd.play('miss');
 s.failHint=reason==='locked'?s.landing.why:reason==='timeout'?'水追上来了':reason==='break'?'木板掉了，落地后快跳':reason==='far'?'跳远了，早一点松手':reason==='low'?'再按久一点，跳得更高':'差一点，再多蓄点力';
 const f=s.floor;
 V.fail(s,reason);
 s.phase='return';s.since=s.time;s.camera=V.row(s).y;s.fx=[];
 if(f!==s.floor)s.failHint='回到存档点 · 再试一次';
 if(challengeMiss())return;
 hud();cue(s.failHint);persist()
}
function land(){
 const h=s.landing;
 s.phase='land';s.since=s.time;s.previous=V.row(s).y;
 const events=V.arrive(s,h);s.failHint='';
 snd.play(events.includes('风铃')?'bell':h.perfect?'good':'land');
 const extra=events[0]||'';
 burst(h.center,Miao.padY(V.row(s),s.time)+12,(h.perfect?'正中！':'')+extra);
 if(events.includes('存档'))notice('已到存档点',960);
 if(events.includes('故事'))notice('捡到一段街巷往事 · 通关带回小屋',1800);
 challengeLand(h);hud();cue('');persist()
}
function settled(){
 s.phase='idle';s.since=s.time;
 if(V.rewind(s)){
  s.camera=V.row(s).y;changed();notice('月影记住了 · 现在走另一边');snd.play('bell');return
 }
 if(!next()){finish();return}
 inputHint()
}
function tick(dt){
 s.time+=dt;s.fx=s.fx.filter(f=>s.time-f.start<f.life);
 if(s.phase!=='return'&&s.started&&next()){
  s.run.time+=dt;
  if(V.timeLimit(s)&&(s.left=Math.max(0,s.left-dt))<=0){miss('timeout');return}
 }
 if((s.phase==='idle'||s.phase==='charge')&&V.fragTime(s)&&s.time-s.sinceLand>V.fragTime(s)){miss('break');return}
 meters();
 if(s.phase==='charge')calculate();
 if(s.phase==='jump'){
   const j=s.jump,d=s.time-j.t,goal=s.landing;
   if(goal.p>=0&&d>=goal.duration)land();
   else if(goal.p<0){
    const pt=position(j,d),fallTime=goal.duration??(j.vy/j.g);
    if(d>fallTime+.08&&(pt.y<V.row(s).y-29||pt.x<-38||pt.x>458||d>fallTime+.38))miss()
   }
 }else if(s.phase==='land'){
   const p=ease((s.time-s.since)/.37);
   s.camera=mix(s.previous,V.row(s).y,p);
   if(p>=1)settled()
 }else if(s.phase==='return'&&s.time-s.since>=.46){s.phase='idle';s.since=s.time;inputHint()}
}
let prevDraw=0;
function step(stamp){
 const dt=clamp((stamp-lastStamp)/1000,0,.083);lastStamp=stamp;
 if(!document.hidden){
  if(!modal){
   s.wallTime+=dt;
   if(view==='game'){
    tick(dt);
    if(s.phase!=='idle'||s.fx.length||s.time-s.skySince<.8||s.rows[s.floor].pads[s.pad].amp||s.rows[s.floor+1]?.pads[0].amp||stamp-prevDraw>=32){art.draw(s);prevDraw=stamp}
   }else{
    homeTime+=dt;finaleTick();if(stamp-prevDraw>=32||s.wallTime-s.petStart<.8){art.room(s,homeTime);prevDraw=stamp}
   }
  }
  if(modal!=='pause')snd.tick()
 }
 frameId=requestAnimationFrame(step)
}
function paint(){if(view==='home')art.room(s,homeTime);else art.draw(s)}
function resize(){art.resize();paint()}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
game.addEventListener('pointerdown',e=>{
 if(modal||!e.isPrimary||e.button!==0)return;e.preventDefault();document.activeElement?.blur();
 if(view==='home'){
  if(s.finale)return;
  activate();
  const id=art.hit(e.clientX,e.clientY);
  if(id!==undefined){
   s.pet=id;s.petStart=s.wallTime;snd.play('swap',id);
   notice(C[id].name+' · '+['在阳光下伸个懒腰','把胡萝卜藏进了篮子','在窗边唱了一小段歌','给你留了一颗松果','两边脸颊都装满了','悄悄拨响了铃铛'][id],1500)
  }
  return
 }
 game.setPointerCapture?.(e.pointerId);attempt(e.pointerId)
});
game.addEventListener('pointerup',e=>release(e.pointerId));
for(const event of ['pointercancel','lostpointercapture'])game.addEventListener(event,e=>{if(e.pointerId===activeInput)cancel()});
game.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(modal)goBack();else if(s.finale)closeEnding();else if(view==='home')leaveHome();else if(s.phase==='charge')cancel();else pause();return
 }
 if(modal||view==='home'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyZ'){reverse();return}
 if(e.code==='Space'){
  if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  e.preventDefault();if(!e.repeat)attempt('key')
 }
 if(/^[1-6]$/.test(e.key)&&interactive()&&!e.repeat){activate();const n=Number(e.key)-1;if(V.active(s,n))select(n);else profile(n,'')}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')release('key')});
window.addEventListener('blur',cancel);
window.addEventListener('pageshow',()=>{lastStamp=performance.now()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();snd.hush()}else lastStamp=performance.now()});
function show(id,title,markup,parent=''){
 playingTune++;cancel();hideNote();returnTo=parent;modal=id;
 $('gameUI').inert=true;$('roomUI').inert=true;
 $('shade').hidden=false;
 $('sheetTitle').textContent=title;$('sheetContent').innerHTML=markup;
 $('sheetContent').scrollTop=0;
 showArt();
 $('close').focus({preventScroll:true})
}
function dismiss(){
 hideNote();modal='';returnTo='';$('shade').hidden=true;
 $('gameUI').inert=false;$('roomUI').inert=false;
 document.activeElement?.blur();inputHint();paint()
}
function goBack(){
 if(modal==='perk'||modal==='trialwin'){if(modal==='trialwin')story();else notice('选一个能力继续，或点下方回主线');return}
 if(returnTo){action(returnTo);return}
 if(modal==='finish'){maps();return}
 if(modal==='maps'&&!next()){if(isMain())finish();else story();return}
 if(modal==='over'||modal==='ending'){story();return}
 dismiss()
}
function toggleTheme(){
 if(V.count(save)<75){notice('收集 75 颗星，可以切换小屋的光线');return}
 save.theme=!save.theme;write();hud();paint()
}
function ending(){
 if(!save.complete){notice('先走到第 30 关的尽头吧');return}
 home();hideNote();$('roomUI').hidden=true;$('curtain').hidden=false;
 s.finale={since:s.wallTime,perfect:V.count(save)>=90,step:-1};finaleTick();snd.play('bell')
}
function finaleTick(){
 const a=s.finale;
 if(!a)return;
 const dt=s.wallTime-a.since;
 const lines=[
  ['巷口，清晨五点','最先醒来的，是窗边那只风铃。'],
  ['一双、两双、三双脚印','橘子推开窗，年糕和啾啾跟了进来。'],
  ['再给我们挪点地方','团团抱着鱼干，松果和芝麻也挤进了阳光里。'],
  a.perfect?['一屋星光','九十颗星都亮了。从今往后，最远的窗台也有朋友等你。']:['今天，我们一起回家','当初空荡荡的房间，刚好够大家住。']
 ];
 const step=dt<2.4?0:dt<5?1:dt<8?2:3;
 if(a.step===step)return;
 a.step=step;
 $('lastBadge').textContent=step===3?(a.perfect?'九十星纪念':'主线完结'):'喵不可及 · 尾声';
 $('lastTitle').textContent=lines[step][0];$('lastWords').textContent=lines[step][1];
 if(step)snd.play(step===3?'reward':'good');
 $('portraitSave').hidden=step!==3;
 $('toRoom').textContent=step===3?'看看小屋':'跳过片尾'
}
function closeEnding(snap=false){
 s.finale=null;$('curtain').hidden=true;$('roomUI').hidden=false;hud();paint();if(snap)photo()
}
function home(){
 dismiss();view='home';s.pet=-1;$('gameUI').hidden=true;$('roomUI').hidden=false;
 hud();paint();
 if(!seen.has('home')){notice('点点小动物，和它打个招呼');seen.add('home')}
}
function leaveHome(){
 if(!next()||journey?.failed){story();return}
 dismiss();view='game';$('gameUI').hidden=false;$('roomUI').hidden=true;hud();inputHint();paint()
}
function binder(id,fn,force=false){
 $(id).onclick=()=>{if(modal||(!force&&!interactive()))return;activate();snd.play('click');fn()}
}
function pause(){
 if(modal&&modal!=='pause'&&modal!=='guide'&&modal!=='backup'&&modal!=='restart'&&modal!=='modes')return;
 show('pause','在窗边歇一会儿',
 '<div class="stack">'+green('dismiss',icon('play')+' 继续跳跃')+
 (isMain()?entry('maps',icon('map')+'关卡地图',V.count(save)+' / '+(ALPHA?24:90)+' 星'):entry('story',icon('back')+'回主线','结束本次挑战'))+
 (isMain()?entry('restart',icon('undo')+'重玩本关',fmt(s.level.id)+' · '+s.level.name):'')+
 (ALPHA?'':entry('modes',icon('star')+'特别挑战','每日 · 九命 · 极限'))+
 entry('guide',icon('leaf')+'玩法手册','操作与机关')+
 entry('backup',icon('paw')+'保存与迁移',storageOK?'本机自动保存':'仅本次有效')+
 '<div class="setting">'+button('volume','音效<small>'+(save.volume?'开':'关')+'</small>','act'+(save.volume?' select':''))+button('music','配乐<small>'+(save.music?'开':'关')+'</small>','act'+(save.music?' select':''))+
 (isMain()?button('relaxed','舒缓<small>'+(save.relaxed?'开':'关')+'</small>','act'+(save.relaxed?' select':'')):'')+'</div><div class="sub">'+(isMain()?'舒缓模式有完整轨迹，掉落原地重试，不限时。':'挑战中采用统一规则，离开后本轮结束。')+'</div></div>')
}
function guide(){
 show('guide','玩法手册',
 '<div class="stack"><div><b>按住蓄力 · 松手跳跃</b><p>按住画面或空格，蓄力到顶会回落。黄箭头指向下一排。短跳上吊台，长跳到对面，风和弹性会影响落点。窗帘打开时松手。</p></div>'+
 '<div><b>先看，再跳</b><p>前三关有落点提示，四、五关保留半段虚线。更高处靠自己判断。想看完整轨迹，可换黑猫或在暂停里开启舒缓。</p></div>'+
 '<div><b>让伙伴帮忙</b><p>站稳后点头像或数字 1–6。右下角的伙伴手册能选择全部角色。标有名字的窗台需要对应伙伴。踩爪印后可留守，通过亮灯的门会自动会合。</p></div>'+
 '<div><b>机关与撤销</b><p>落在机关上方会出现操作按钮。可用弯箭头或 Z 撤回上一次操作。越过存档点后不能回头。提示分三步，最后一步才揭晓解法。</p></div>'+
 '<div><b>收集与奖励</b><p>通关时带走鱼干、纪念物和风铃。第一次通关奖一条鱼干，每颗新星再奖一条。三颗星可以分开拿。点左上角关卡名选关，点星星看本关目标。</p></div>'+
 green('dismiss','继续冒险')+'</div>','pause')
}
function profile(n,parent='roster'){
 const a=C[n],own=save.crew.includes(n),usable=V.active(s,n);
 const note=s.board.held.includes(n)?'正在留守，通过机关后就会归队':loan(n)?'本关临时同行 · '+a.unlock+'后入住':own?a.story:icon('lock')+' '+a.unlock;
 show('profile',a.kind+' · '+a.name,
 '<div class="intro">'+critter(n)+'<h2>'+a.skill+'</h2><p>'+a.trait+'</p><div class="sub">滑轮重量　'+'●'.repeat(a.weight)+'　'+a.weight+' 格</div></div>'+
 '<div class="callout">'+note+'</div>'+
 '<div class="actions">'+button('roster','全部伙伴')+(usable&&next()?green('select-'+n,n===s.who?'继续冒险':'换它上场'):green('dismiss','知道了'))+'</div>',parent)
}
function roster(){
 unread=false;hud();
 show('roster','伙伴手册　'+save.crew.length+' / 6',
 '<div class="roster">'+C.map((a,n)=>button('profile-'+n,critter(n)+'<span>'+a.name+'</span><small>'+(s.who===n?'出场中':s.board.held.includes(n)?'留守中':V.active(s,n)?a.skill:save.crew.includes(n)?'本关休息':'查看线索')+'</small>','tile'+(s.who===n?' select':'')+(V.active(s,n)?'':' locked'))).join('')+'</div>'+
 '<p class="sub">'+(ALPHA?'试玩关会借出途中所需的伙伴，正式相遇后才住进小屋。':'点开头像查看技能、重量和相遇线索。')+'</p>'+
 '<div class="actions">'+button(view==='home'?'dismiss':'home',icon('house')+'小屋')+green(view==='home'?'back':'dismiss','继续冒险')+'</div>')
}
function shop(){
 show('shop','小屋布置　'+save.fish+' 条鱼干',
 '<div class="furnishings">'+furn.map(([title,cost,idx],n)=>{
  const own=save.furniture.includes(n),on=save.shown.includes(n);
  return button('buy-'+n,picture('props',idx)+'<span>'+title+'</span><small>'+(on?'已摆好 · 收起':own?'摆出来':cost+' 条鱼干')+'</small>','tile'+(on?' select':''))
 }).join('')+'</div><div class="sub">首次兑换会扣除游戏内的鱼干，摆放和收起都免费。</div><div class="actions">'+button('home','查看小屋')+green('back','继续冒险')+'</div>')
}
function buy(n){
 const cost=furn[n][1];
 const top=$('sheetContent').scrollTop;
 if(save.furniture.includes(n)){
  if(save.shown.includes(n))save.shown=save.shown.filter(k=>k!==n);else save.shown.push(n)
 }else{
  if(save.fish<cost){notice('还差 '+(cost-save.fish)+' 条鱼干，去窗台上找找吧');return}
  save.fish-=cost;save.furniture.push(n);save.shown.push(n);snd.play('reward')
 }
 write();showMoney();paint();shop();$('sheetContent').scrollTop=top
}
function starsHTML(mask){
 return '<span class="stars" aria-label="'+V.stars(mask)+' 颗星">'+[1,2,4].map(k=>'<i class="'+(mask&k?'gold':'')+'">'+icon('star')+'</i>').join('')+'</span>'
}
function goals(level,mask,live=false){
 const totals=(live?s.fishRows:D.makeRows(level).filter(r=>r.pads.some(p=>p.fish))).length;
 return '<div class="goals">'+['到达小木屋','收齐本关鱼干　'+(live?s.run.fish.length+' / ':'')+totals,D.describe(level.tech)].map((str,i)=>'<div class="'+((mask>>i)&1?'won':'')+'">'+icon('star')+str+'</div>').join('')+'</div>'
}
function task(){
 if(s.mode==='climb'){show('task','攀登纪录','<div class="intro">'+critter(s.who)+'<h2>本轮 '+s.floor+' 层</h2><p>最高 '+save.top+' 层 · 最佳连续精准 '+save.chain+' 次</p></div>'+green('dismiss','继续攀登'));return}
 show('task',s.level.name,'<p>'+s.level.goal+'</p>'+goals(s.level,isMain()?save.medals[s.level.id]:0,true)+
 '<div class="sub">本次 '+s.run.jumps+' 跳 · 精准 '+s.run.perfect+' 次 · 失误 '+s.run.falls+' 次'+(isMain()?'。金星表示之前已完成。':'')+'</div>'+
 '<div class="actions">'+button('hint','看看提示')+green('dismiss','继续跳跃')+'</div>')
}
function hints(n=helpLevel){
 helpLevel=n;
 const a=s.level;
 show('hint',['先看看周围','试试这个思路','这一关的走法'][n],
 '<div class="intro">'+critter(s.who)+'<h2>'+a.name+'</h2></div><div class="callout">'+a.clues[n]+'</div>'+
 '<div class="actions">'+(n===2?button('hint-0','从头看'):button('hint-'+(n+1),n?'查看完整解法':'再给点线索'))+green('dismiss','回去试试')+'</div>')
}
function maps(page){
 if(!isMain()){modes();return}
 mapPage=page??Math.floor((s.level.id-1)/5);
 const ns=ALPHA?D.alpha:Array.from({length:5},(_,i)=>mapPage*5+i+1);
 const nav=ALPHA?'<div class="sub">八关任选 · 后期所需伙伴可临时同行</div>':
 '<div class="chapnav">'+button('page-'+mod(mapPage-1,6),icon('back'),'act')+'<b>'+fmt(mapPage+1)+'　'+chapters[mapPage][0]+'</b>'+button('page-'+mod(mapPage+1,6),icon('next'),'act')+'</div>';
 show('maps',(ALPHA?'八关试玩':'窗台地图')+'　'+V.count(save)+' / '+(ALPHA?24:90)+' ★',nav+
 '<div class="route">'+ns.map(n=>{
   const a=byId(n),open=canOpen(n);
   return '<button class="level'+(n===s.level.id?' current':'')+'" data-action="info-'+n+'" '+(open?'':'disabled')+'><b>'+fmt(n)+'</b><span>'+a.name+'</span>'+(open?starsHTML(save.medals[n]):icon('lock'))+'</button>'
 }).join('')+'</div>'+
 '<div class="actions">'+button('album','手记')+(ALPHA?'':button('prizes','星星'))+(ALPHA?green(next()?'dismiss':'story',next()?'继续跳跃':'回到主线'):green('modes','特别挑战'))+'</div>')
}
function info(n){
 const a=byId(n);if(!canOpen(n))return;
 const same=s.level.id===n&&next(),saved=save.medals[n];
 show('info',fmt(n)+' · '+a.name,'<div class="intro">'+(a.guest?critter(a.guest):a.story!=null?picture(...D.tales[a.story].slice(2)):picture('garden',9))+
 '<p>'+a.goal+'</p></div>'+goals(a,saved)+
 (a.team?'<div class="sub">同行伙伴　'+a.team.map(n=>C[n].kind).join('、')+'</div>':'')+
 (next()&&s.floor&&!same?'<p class="sub">切换关卡会离开现在的路线，已获得的星星都会保留。</p>':'')+
 '<div class="actions">'+button(same?'restart':'maps',same?'重新开始':'回地图')+green(same?'dismiss':'move-'+n,same?'继续本关':'出发')+'</div>','maps')
}
function restart(){
 show('restart','从头再来？','<p>本关从起点重新出发。已结算的星星、伙伴和小屋摆设都会保留。</p><div class="actions">'+button('dismiss','继续当前进度')+green('move-'+s.level.id,'重新开始')+'</div>')
}
function album(){
 show('album','街巷手记　'+save.tales.length+' / 6','<div class="stack">'+D.tales.map(([name,text,k,idx],i)=>save.tales.includes(i)?
 '<div class="memory">'+picture(k,idx)+'<span><b>'+name+'</b><p>'+text+'</p></span></div>':
 '<div class="entry">'+icon('lock')+'<span>'+chapters[i][0]+'</span><small>第 '+[5,10,15,20,25,30][i]+' 关</small></div>').join('')+'</div>'+
 (V.count(save)>=45?'<div class="callout"><b>第七封信 · 窗边留灯</b><p>给明天才搬来的朋友，窗户没锁，橱柜里有小鱼干。我们在地毯上给你留了最软的一角。</p></div>':'')+
 '<div class="actions">'+button('maps','返回地图')+green('home','看看小屋')+'</div>','maps')
}
function finish(){
 if(!isMain()){challengeEnd();return}
 if(next())return;
 const n=s.level.id;
 if(lastWin?.run!==s.run){
  lastWin={run:s.run,...V.award(save,s)};
  if(lastWin.unlocks.length)unread=true;
  snd.play('reward');write();hud()
 }
 const {mask,bonus,unlocks,previous,now}=lastWin;
 const partner=unlocks[0],t=s.run.tale?D.tales[s.level.story]:null;
 const destination=ALPHA?D.alpha[D.alpha.indexOf(n)+1]:n<30?n+1:null;
 const main=partner!=null?critter(partner):t?picture(...t.slice(2)):critter(s.who);
 const caption=partner!=null?C[partner].name+'搬进了小屋':t?'捡到《'+t[0]+'》':V.stars(mask)===3?'三颗星都到手了':'顺利到家';
 show('finish',fmt(n)+' · '+s.level.name,
 '<div class="intro result">'+main+'<h2>'+caption+'</h2>'+starsHTML(mask)+
 '<p>'+(partner!=null?C[partner].trait:'共 '+s.run.jumps+' 跳 · 精准 '+s.run.perfect+' 次 · 跌落 '+s.run.falls+' 次')+'</p></div>'+
 goals(s.level,mask,true)+'<div class="sub">本次鱼干 +'+bonus+'　·　累计 '+now+' 星'+(s.run.bell?'　·　带回风铃':'')+'</div>'+
 milestone(previous,now)+
 '<div class="actions">'+button('move-'+n,'再来一局')+(destination?green('move-'+destination,'下一关 '+icon('next')):green(ALPHA?'maps':'ending',ALPHA?'试玩地图':'一起回家'))+'</div>'+
 '<div class="actions">'+button('maps',icon('map')+'选关')+button('home',icon('house')+'小屋')+(t?button('album','手记'):'')+'</div>')
}
function backup(){
 show('backup','本地存档','<p>通关、落地、解谜和布置小屋后自动保存。移动网页或清理浏览器前，请先复制存档码。</p>'+
 '<textarea class="saveText" id="saveText" spellcheck="false" aria-label="存档码"></textarea>'+
 '<div class="actions">'+green('copy','复制存档码')+button('import','检查导入')+'</div>'+
 '<p class="sub">新档从第一关开始。希望继承时，在这里粘贴原版 MEOW1 或新版 MEOW2 存档码。不会改动旧版文件。</p>','pause');
 $('saveText').value='MEOW2-'+btoa(unescape(encodeURIComponent(JSON.stringify(save))))
}
function checkImport(){
 try{
  const txt=$('saveText').value.trim();
  if(!/^MEOW[12]-/.test(txt)||txt.length>131072)throw Error();
  const data=JSON.parse(decodeURIComponent(escape(atob(txt.slice(6)))));
  if(![1,2].includes(data.version)||!Array.isArray(data.crew)||!Number.isInteger(data.high))throw Error();
  imported=V.restore(data,ALPHA);
  show('import','确认替换存档','<p>准备带回 '+imported.crew.length+' 位伙伴、'+imported.furniture.length+' 件摆设和 '+imported.fish+' 条鱼干。'+
   (data.version===1||data.alpha!==ALPHA?'跨版本迁移会从新主线第一关开始。':'将恢复到第 '+imported.level+' 关。')+
   '当前版本的进度将被替换。</p><div class="actions">'+button('backup','先不换')+green('apply','确认导入')+'</div>','backup')
 }catch{notice('请粘贴完整的 MEOW1 或 MEOW2 存档码')}
}
async function copy(){
 const node=$('saveText');node.focus();node.select();
 try{await navigator.clipboard.writeText(node.value);notice('已复制')}
 catch{try{if(!document.execCommand('copy'))throw Error();notice('已复制')}catch{notice('文字已选中，请手动复制')}}
}
function photo(){
 // 合影使用此刻的小屋和住客，不上传存档或图像。
 let snap;try{snap=art.postcard(s)}catch{notice('请从打包好的单文件游戏里保存合影');return}
 show('photo','小屋合影','<img class="postcard" id="postcard" alt="我的向阳小屋和小伙伴们"><div class="actions">'+button('dismiss','回小屋')+'<a class="act positive" id="takePhoto" download="喵不可及-向阳小屋.jpg">保存合影</a></div><p class="sub">在手机上也可以长按照片保存。</p>');
 $('postcard').src=snap;$('takePhoto').href=snap
}
// CHALLENGE_BEGIN
const prizes=[[10,'窗边彩旗','小屋窗前多了一串手缝的小彩旗。'],[20,'雀跃时刻','点小屋里的伙伴，大家会一起跳起来。'],[30,'九命挑战','挑三位伙伴，挑战随机街巷。'],[45,'灯下的信','夜灯和第七封手记送到小屋了。'],[60,'秘密天台','地图里多出两条高难度小路。'],[75,'暮色小屋','点小屋的门牌，随时切换午后与暮色。'],[90,'一屋星光','可以在星星手册里重看特别结局。']];
let journey=null,draft=[],rewardChoices=[],depart='',lastDaily=null;
function milestone(a,b){
 return prizes.filter(([k])=>a<k&&b>=k).map(([k,title,desc])=>'<div class="callout">★ '+k+'　'+title+'<p>'+desc+'</p></div>').join('')
}
function rewards(){
 const total=V.count(save);
 show('prizes','星星手册　'+total+' / 90',
 '<div class="stack">'+prizes.map(([k,title,desc])=>'<div class="prize'+(total>=k?' unlocked':'')+'"><b>'+icon(total>=k?'star':'lock')+k+'</b><div><strong>'+title+'</strong><small>'+desc+'</small></div></div>').join('')+'</div>'+
 '<div class="actions">'+button('maps','地图')+(save.complete?green('ending','重看结局'):green('home','回小屋'))+'</div>','maps')
}
function modeLabel(){
 if(s.mode==='daily')return '每日 · '+s.level.name;
 if(s.mode==='nine')return '九命 · 第 '+journey.stage+' 关';
 if(s.mode==='secret')return '秘境 · '+s.level.name;
 return '极限攀登 · '+s.floor+' 层'
}
function runLabel(){return s.mode==='nine'?'♥ '+journey.lives+'　精准 '+journey.points+'/5':'连中 '+journey.combo+'　最高 '+save.top}
function modes(){
 const now=dateKey(),last=save.daily?.key===now?save.daily:null,total=V.count(save);
 const list=[
 ['daily','每日谜题','今天的新路线',last?V.stars(last.stars)+' 星 · '+last.time+' 秒':'每日一题 · 借出伙伴','garden',7],
 ['nine','九命挑战',total<30?'还差 '+(30-total)+' 星开启':'三位伙伴一起出发',total<30?'30 星解锁':'最高 '+save.nine+' 关','garden',10],
 ['climb','极限攀登','一次失足即结束','最高 '+save.top+' 层','garden',9],
 ['secret','秘密天台','两条隐藏路线',total<60?'60 星解锁':'已点亮 '+V.stars(save.bonus&3)+' / 2','garden',11]
 ];
 show('modes','特别挑战',
 '<div class="stack">'+list.map(([k,name,sub,record,atlas,id])=>button('trial-'+k,picture(atlas,id)+'<span>'+name+'<small>'+sub+'</small></span><em>'+record+'</em>','entry special')).join('')+'</div>'+
 '<div class="callout">'+(isMain()?'挑战和主线分别记录，回到主线可从原处接着玩。':'正在进行 '+modeLabel()+'。换模式或回到主线会结束本轮。')+'</div>'+
 '<div class="actions">'+button(isMain()?'maps':'story','回主线')+(isMain()?green('prizes','星星手册'):green('dismiss','继续本轮'))+'</div>')
}
function trialMenu(mode){
 depart=mode;
 if(mode==='nine'){
  if(V.count(save)<30){notice('集齐 30 颗星开启九命挑战');return}
  draft=save.crew.slice(0,3);party();return
 }
 if(mode==='secret'){
  if(V.count(save)<60){notice('集齐 60 颗星才能打开秘密天台');return}
  show('secret','秘密天台','<p>隐藏小路没有存档点。每条小路首次过关可带回 5 条鱼干。</p><div class="stack">'+
   [0,1].map(i=>entry('secret-'+i,icon(save.bonus&(1<<i)?'star':'moon')+D.secrets[i].name,D.secrets[i].rows.length+' 扇窗')).join('')+'</div><div class="actions">'+button('modes','返回挑战')+'</div>','modes');
  return
 }
 const daily=mode==='daily',seed=dateKey(),l=daily?Trials.generate('daily',seed):null;
 const rec=save.daily?.key===seed?save.daily:null;
 const copy=daily?'按今天的路线通关。三位伙伴只在本关临时同行。':'一路往上，移动木板会越来越窄，风也会变强。掉落一次，这趟旅程就结束了。';
 show('trial',daily?'今日谜题':'极限攀登',
 '<div class="intro">'+(daily?'<div class="visitors">'+l.team.map(n=>critter(n)).join('')+'</div>':critter(save.who))+
 '<h2>'+(daily?l.name:'再高一层，看看远方')+'</h2><p>'+copy+'</p></div>'+
 (daily?goals(l,rec?.stars||0):'')+
 '<div class="callout">'+(daily?rec?'今日最佳　'+V.stars(rec.stars)+' 星 · '+rec.time+' 秒 · 失误 '+rec.falls+' 次':'每天零点换题 · 首次过关奖励两条鱼干':'个人最高 '+save.top+' 层 · 最佳连续精准 '+save.chain+' 次')+'</div>'+
 '<div class="actions">'+button('modes','返回')+green('depart','开始挑战')+'</div>','modes')
}
function party(){
 show('party','九命挑战 · 选三位伙伴',
 '<p class="sub">本轮共用 9 条命。每 5 次精准回复一条命，每过 5 关选一个能力。关卡会根据你的队伍生成。</p>'+
 '<div class="roster">'+C.map((a,i)=>save.crew.includes(i)?button('draft-'+i,critter(i)+'<span>'+a.name+'</span><small>'+a.skill+'</small>','tile'+(draft.includes(i)?' select':'')):'<div class="tile locked">'+icon('lock')+'<small>'+a.unlock+'</small></div>').join('')+
 '</div><p class="sub">按出场顺序　'+draft.map(n=>C[n].name).join(' · ')+'</p>'+
 '<div class="actions">'+button('modes','返回')+green('depart',draft.length===3?'出发':'还差 '+(3-draft.length)+' 位')+'</div>','modes')
}
function draftPartner(n){
 if(!save.crew.includes(n))return;
 if(draft.includes(n))draft=draft.filter(i=>i!==n);
 else if(draft.length<3)draft.push(n);
 else {notice('先点一位已选的伙伴让它休息');return}
 party()
}
function beginTrial(mode=depart,secret=0){
 if(mode==='nine'&&(draft.length!==3||V.count(save)<30))return;
 if(mode==='secret'&&V.count(save)<60)return;
 const seed=mode==='daily'?dateKey():Math.floor(Math.random()*0x7fffffff);
 const team=mode==='daily'?Trials.crewFor(seed):mode==='nine'?[...draft]:[...save.crew];
 journey={mode,stage:1,lives:9,seed,team,secret,perks:[],points:0,combo:0,best:0,shield:0,earned:0,failed:false};
 nextTrial()
}
function nextTrial(){
 const j=journey;
 const level=j.mode==='secret'?D.secrets[j.secret]:Trials.generate(j.mode,j.seed,j.stage,j.team,j.perks);
 const who=j.stage>1?s.who:j.mode==='climb'?save.who:j.team[0];
 start(level,{mode:j.mode,team:j.team,who,perks:j.perks});
 if(j.mode==='nine')notice('第 '+j.stage+' 关 · '+level.name,1250)
}
function extendClimb(){
 const j=journey;j.stage++;
 const l=Trials.generate('climb',j.seed,j.stage,j.team);
 const tail=s.rows.at(-1);
 for(const r of D.makeRows(l).slice(1)){
  r.i+=tail.i;r.y+=tail.y;r.homeY=r.y;s.rows.push(r)
 }
}
function challengeLand(hit){
 if(isMain()||!journey)return;
 const j=journey;
 if(s.mode==='climb'){
  j.combo=hit.perfect?j.combo+1:0;j.best=Math.max(j.best,j.combo);
  save.chain=Math.max(save.chain,j.best);save.top=Math.max(save.top,s.floor);
  if(s.floor>=s.rows.length-3)extendClimb();
  if(V.row(s).chapter!==s.chapter){
   s.skyFrom=s.chapter;s.skySince=s.time;s.chapter=V.row(s).chapter;
   notice('第 '+s.floor+' 层 · '+chapters[s.chapter][0],1000)
  }
 }
 if(s.mode==='nine'&&hit.perfect&&++j.points>=5){
  j.points=0;
  if(j.lives<9){j.lives++;notice('精准五次 · 恢复一条命',1000)}
 }
}
function challengeMiss(){
 if(isMain()||!journey)return false;
 const j=journey;
 if(s.mode==='secret')V.resetCheck(s);
 if(s.mode==='nine'){
  if(V.perk(s,'grace')&&s.run.falls===1)notice('猫咪的直觉保护了你');
  else if(j.shield>0){j.shield--;notice('落叶接住了你')}
  else j.lives--;
  if(j.lives>0)return false
 }else if(s.mode!=='climb')return false;
 j.failed=true;s.phase='idle';s.since=s.time;hud();write();over();return true
}
function over(){
 const j=journey,nine=s.mode==='nine';
 show('over',nine?'九条命的小旅行':'这次看到了更远的风景',
 '<div class="intro">'+critter(s.who)+'<h2>'+(nine?'通过 '+(j.stage-1)+' 关':'爬到第 '+s.floor+' 层')+'</h2><p>'+
 (nine?'本轮带回 '+j.earned+' 条鱼干 · 最高纪录 '+save.nine+' 关':'本轮连续精准 '+j.best+' 次 · 个人最高 '+save.top+' 层')+'</p></div>'+
 '<div class="actions">'+button('story','回主线')+green(nine?'trial-nine':'depart-climb','再来一轮')+'</div>')
}
function challengeEnd(){
 const j=journey;
 if(!j)return;
 if(j.failed){over();return}
 if(j.finished===s.run){drawTrialEnd();return}
 j.finished=s.run;j.mask=V.results(s);j.lastBonus=0;
 if(s.mode==='daily'){
  const last=save.daily?.key===j.seed?save.daily:null;
  const now={key:j.seed,stars:j.mask,perfect:s.run.perfect,falls:s.run.falls,time:Math.ceil(s.run.time)};
  if(!last||V.stars(now.stars)>V.stars(last.stars)||V.stars(now.stars)===V.stars(last.stars)&&now.time<last.time)save.daily=now;
  if(!last)j.lastBonus=2
 }
 if(s.mode==='secret'&&!(save.bonus&1<<j.secret)){save.bonus|=1<<j.secret;j.lastBonus=5}
 if(s.mode==='nine'){
  save.nine=Math.max(save.nine,j.stage);
  if(j.stage%5){
   j.stage++;write();nextTrial();return
  }
  j.lastBonus=V.perk(s,'double')?4:2;rewardChoices=Trials.offers(j)
 }
 j.earned+=j.lastBonus;save.fish+=j.lastBonus;write();showMoney();snd.play('reward');drawTrialEnd()
}
function drawTrialEnd(){
 const j=journey;
 if(s.mode==='nine'){
  show('perk','第 '+j.stage+' 关 · 选一个能力',
  '<p>剩余 '+j.lives+' 条命，鱼干 +'+j.lastBonus+'。能力只在这一轮生效。</p><div class="stack">'+
  rewardChoices.map((p,i)=>button('perk-'+i,icon('star')+'<span>'+p[1]+'<small>'+p[2]+'</small></span>','entry special')).join('')+'</div>'+
  '<div class="actions">'+button('story','结束本轮，回主线')+'</div>');return
 }
 show('trialwin',s.mode==='daily'?'今天的窗灯亮了':'抵达秘密天台',
 '<div class="intro result">'+critter(s.who)+'<h2>'+s.level.name+'</h2>'+starsHTML(j.mask)+'<p>'+Math.ceil(s.run.time)+' 秒 · '+s.run.perfect+' 次精准 · 鱼干 +'+j.lastBonus+'</p></div>'+
 goals(s.level,j.mask,true)+'<div class="actions">'+button('story','回主线')+green('repeat','再试一次')+'</div>')
}
function takePerk(n){
 const j=journey,p=rewardChoices[n]?.[0];
 if(!p||modal!=='perk')return;
 if(p==='life')j.lives=Math.min(9,j.lives+1);
 else if(p==='snack'){save.fish+=2;j.earned+=2}
 else if(p==='shield')j.shield++;
 else if(p==='lucky')j.points=4;
 else j.perks.push(p);
 j.stage++;nextTrial()
}
function extraAction(k,n,id){
 const str=id.split('-')[1];
 const fn={modes,prizes:rewards,ending,theme:toggleTheme,trial:()=>trialMenu(str),draft:()=>draftPartner(n),depart:()=>beginTrial(str||depart),secret:()=>beginTrial('secret',n),repeat:()=>beginTrial(journey.mode,journey.secret),perk:()=>takePerk(n)};
 fn[k]?.()
}
// CHALLENGE_END

function action(id){
 const [k,v]=id.split('-'),n=Number(v);
 const acts={pause,dismiss,guide,back:leaveHome,home,roster,profile:()=>profile(n),select:()=>select(n),shop,buy:()=>buy(n),maps:()=>maps(mapPage),move:()=>openLevel(n),story,finish,backup,copy,import:checkImport,album,
  task,hint:()=>hints(v==null?helpLevel:n),restart,info:()=>info(n),page:()=>maps(n),
  apply:()=>{if(imported){Object.assign(save,imported);imported=null;write();story();notice('存档已导入')}},
  volume:()=>{save.volume=!save.volume;write();hud();pause()},
  music:()=>{save.music=!save.music;activate();write();pause()},
  relaxed:()=>{save.relaxed=!save.relaxed;s.soft=save.relaxed;
   if(s.level.clock&&s.soft)s.left=s.level.clock;
   s.sinceLand=s.time;write();hud();pause()}
 };
 if(acts[k])acts[k]();else if(!ALPHA)extraAction(k,n,id)
}
$('sheetContent').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;activate();snd.play('click');action(b.dataset.action)});
$('tools').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;activate();perform(b.dataset.action)});
$('close').onclick=goBack;
$('shade').onclick=e=>{if(e.target===$('shade'))goBack()};
binder('pause',pause,true);
binder('sound',()=>{save.volume=!save.volume;write();hud();if(save.volume)snd.play('good');notice(save.volume?'音效已开启':'音效已关闭')},true);
binder('house',home);binder('purse',shop);binder('book',roster);binder('place',()=>maps());binder('trait',()=>profile(s.who,''));
binder('task',task);binder('tip',()=>hints());binder('undo',reverse);
binder('toRoom',()=>closeEnding());binder('portraitSave',()=>closeEnding(true));binder('theme',toggleTheme);binder('photo',photo);binder('back',leaveHome);binder('roomMoney',shop);binder('decor',shop);binder('homeFriends',roster);
story();
$('loading').hidden=true;
if(!storageOK)notice('浏览器未开放存储，退出前请复制存档码。',3800);
if(ALPHA&&save.visits===1)notice('点左上角关卡名，可以任选八关',2800);
lastStamp=performance.now();frameId=requestAnimationFrame(step);
})();
