// 坐标单位为巷宽的 1/420。y 轴向上。预测、动画、测试共享同一组力学方程。
const Miao=(()=>{
'use strict';
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const mod=(v,n)=>((v%n)+n)%n;
const creatures=[
 ['橘猫','橘子','脚稳，推得动','落地时能勾住边沿，还能推开重花盆。',0,'红围巾是搬家那天收到的礼物。',3],
 ['白兔','年糕','跳得更高','长耳标记的高窗，年糕一蹬腿就能上去。',3,'窗帘后伸出一双长耳朵，兜里还揣着一根胡萝卜。',2],
 ['麻雀','啾啾','乘风滑翔','展翅时不受侧风影响，能穿过强风口。',7,'它衔来一段棉线，打算在窗边安家。',1],
 ['松鼠','松果','空中再跳一次','飞行中再点一下补跳，能勾到半空的绳结。',13,'松果把一袋珍藏的坚果也带来了。',2],
 ['仓鼠','团团','钻洞，吸鱼干','能钻过小洞。同排另一边的鱼干也会飞过来。',9,'两边腮帮鼓鼓的，给大家带了好多存粮。',1],
 ['黑猫','芝麻','看见隐藏的路','能照亮月光台，看见落点，蓄力也会慢一些。',19,'夜里的风铃响了两声，窗台上多了只小黑猫。',3]
].map(([kind,name,skill,trait,at,story,weight],id)=>({kind,name,skill,trait,at,unlock:at?'通过第 '+at+' 关':'从小屋出发',story,weight,id}));
const chapters=[
 ['晴天的老街','晴天','sun'],['风吹过的午后','微风','wind'],['下雨的屋檐','小雨','rain'],
 ['黄昏的小巷','黄昏','dusk'],['月亮的另一面','星夜','night'],['天亮之前','晨光','dawn']
];
const furn=[
 ['向阳小灯',4,4],['窗下书柜',7,5],['旧收音机',5,6],['星月木屋',9,7],
 ['蜂蜜沙发',8,8],['旅行箱',4,9],['茉莉盆栽',5,10],['鱼干碗',3,11]
];
function rand(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}}
function dateKey(now=new Date()){return now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate()}
const padX=(row,p,t)=>row.pads[p].x+row.pads[p].amp*Math.sin(t*row.rate+row.phase);
// 晾衣板沿弧线摆动。升降篮可在垂直方向独立移动。
const padY=(r,t)=>{
 const p=r.pads[0],u=t*r.rate+r.phase;
 if(p.swing){const v=p.amp*Math.sin(u);return r.y+90-Math.sqrt(8100-v*v)}
 return r.y+(p.lift||0)*Math.sin(u)
};
const windAt=(r,t)=>r.gust?Math.round(r.gust*Math.sin(t*1.48*(r.factor||1)+r.phase)):r.wind;
const opened=(r,p,t)=>!p.shutter||mod(t+r.phase,p.shutter)<p.shutter*.62;
function launch(rows,floor,pad,who,power,t,drift=0){
 const a=rows[floor], b=rows[floor+1], ledge=a.pads[pad],height=padY(b,t)-padY(a,t);
 const x=padX(a,pad,t)+drift, g=who===2?1380:1800;
 const spring=ledge.air?(a.glide?87:65):[2,5].includes(ledge.skin)?23:0;
 const apex=Math.max(30,.84*height)+power*134+(who===1?38:0)+spring;
 const vy=Math.sqrt(2*g*apex);
 const vx=(68+505*power**1.22)*(who===2?.88:1)*b.sign;
 return {x,y:padY(a,t),vx,vy,g,ax:who===2?0:windAt(b,t),t,who,boost:false,power}
}
function position(j,d){
 return {x:j.x+j.vx*d+j.ax*d*d*.5,y:j.y+j.vy*d-j.g*d*d*.5}
}
function boost(j,d,row){
 const p=position(j,d),dy=Math.max(padY(row,j.t+d)-p.y,0);
 return {...j,x:p.x,y:p.y,vx:row.sign*168,vy:Math.sqrt(2*j.g*(dy+43)),t:j.t+d,boost:true}
}
function descend(j,target){
 const disc=j.vy*j.vy-2*j.g*(target-j.y);
 return disc<0?null:(j.vy+Math.sqrt(disc))/j.g
}
function arrival(j,row){
 const pad=row.pads[0];
 if(!pad.lift&&!pad.swing)return descend(j,row.y);
 // 飞行轨迹与平台高度的交点取下降段。上升时可以穿过平台。
 const high=j.vy/j.g;
 let a=high,b=high+.85;
 const gap=d=>j.y+j.vy*d-j.g*d*d*.5-padY(row,j.t+d);
 if(gap(a)<0)return null;
 for(let i=0;i<17;i++){const q=(a+b)/2;if(gap(q)>0)a=q;else b=q}
 return b
}
function predict(j,row,extra=0){
 const duration=arrival(j,row);
 if(duration===null)return {p:-1,reason:'low',duration:null};
 const at=j.t+duration;
 const x=position(j,duration).x;
 const hits=row.pads.map(({w,skin},i)=>{
  const center=padX(row,i,at), offset=x-center;
  const margin=w/2+(j.who===0?7:-3)-(skin===4?6:0)+extra;
  return {duration,x,center,offset,margin,p:i,perfect:Math.abs(offset)<=Math.min(w*.2,18)+extra}
 });
 const best=hits.sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset))[0];
 if(Math.abs(best.offset)>best.margin)return {...best,p:-1,reason:best.offset*row.sign<0?'short':'far'};
 return best
}
function targetPower(rows,floor,pad,who,t,target=0,drift=0){
 const b=rows[floor+1];let l=0,r=1;
 for(let i=0;i<15;i++){
  const power=(l+r)/2;
  const j=launch(rows,floor,pad,who,power,t,drift),d=arrival(j,b);
  if(d==null||(position(j,d).x-padX(b,target,t+d))*b.sign<0)l=power;
  else r=power
 }
 return r
}
function chargePeriod(who,level,misses){
 return (who===5?1.92:level<=3?1.58:level<=10?1.42:level<=20?1.34:1.26)*(misses>=2?1.2:1)
}
function chargePower(seconds,period){return 1-Math.abs(1-mod(seconds/period,2))}
return {clamp,mix,mod,ease,creatures,chapters,rand,dateKey,padX,padY,windAt,opened,launch,position,boost,descend,predict,targetPower,chargePower,chargePeriod,furn};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Miao;
