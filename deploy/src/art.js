/* 运行时使用原画图集的各个独立帧。所有屏幕共用同一套世界坐标。 */
function createArt(canvas,art){
'use strict';
const {clamp,mix,ease,mod,position,padX,chapters,predict,targetPower,launch}=Miao;
const ctx=canvas.getContext('2d',{alpha:false});
const V=Voyage;
const tau=Math.PI*2;
const lowMotion=window.matchMedia('(prefers-reduced-motion:reduce)');
let W,H,S,X,R,ox,base,roomX,roomW,floorScreen;
let hits=[];
function resize(){
 const w=canvas.clientWidth||420,h=canvas.clientHeight||780;
 S=Math.min(w/420,h/760);W=w/S;H=h/S;
 R=Math.min(window.devicePixelRatio||1,2.6,Math.sqrt(3500000/(w*h)));
 X=clamp(W/420,1,1.92);ox=W/2-210*X;
 floorScreen=H*(h<570?.59:.625);
 roomW=Math.min(W,H*.60);roomX=(W-roomW)*.5;
 canvas.width=Math.ceil(w*R);canvas.height=Math.ceil(h*R);
 ctx.setTransform(S*R,0,0,S*R,0,0);
 ctx.imageSmoothingQuality='medium'
}
const screen=x=>ox+x*X;
const polar=(x,y,w,h,rot=0)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,rot,0,tau);ctx.fill()};
function stamp(key,index,x,y,w,h,flip=false,rotate=0,source=ctx){
 const box=ATLAS[key][index], height=h||w*box[3]/box[2];
 if(rotate||flip){source.save();source.translate(x,y);if(rotate)source.rotate(rotate);if(flip)source.scale(-1,1);source.drawImage(art[key],...box,-w/2,-height,w,height);source.restore()}
 else source.drawImage(art[key],...box,x-w/2,y-height,w,height);
 return height
}
function spriteFor(id,frame=0){return ['crew'+(1+Math.floor(id/3)),(id%3)*4+frame]}
function icon(key,idx,cls='',face=false){
 const el=document.createElement('canvas'),c=el.getContext('2d'),box=ATLAS[key][idx];
 el.className=cls;el.setAttribute('aria-hidden','true');
 if(face){
  el.width=el.height=168;
  const k=key==='crew1'?[0.65,0.60,0.69]:[0.71,0.61,0.72],at=k[Math.floor(idx/4)];
  const w=236,h=w*box[3]/box[2];c.drawImage(art[key],...box,84-w*at,10,w,h)
 }else{
  el.width=240;el.height=Math.round(240*box[3]/box[2]);c.drawImage(art[key],...box,0,0,el.width,el.height)
 }
 return el
}
function animal(id,x,y,dir,frame=0,scale=1,roll=0){
 const widths=[[85,87,109,78],[71,78,81,72],[59,61,61,80],[92,89,98,76],[59,65,66,59],[86,83,99,72]];
 const w=widths[id][frame]*scale;
 stamp(...spriteFor(id,frame),x,y+1.5,w,null,dir<0,roll)
}
function rest(id,x,y,dir,nap,size=1,t=0){
 const widths=nap?[92,78,68,98,62,92]:[83,65,58,90,58,86];
 const w=widths[id]*size;
 const h=stamp('nap',id*2+(nap?1:0),x,y+1,w,null,dir<0,.011*Math.sin(t*2+id));
 if(nap&&!lowMotion.matches){
  ctx.save();ctx.font='bold 12px Georgia';ctx.fillStyle='#fffbee';ctx.shadowColor='#63341a';ctx.shadowBlur=3;
  for(let j=0;j<2;j++){
   const f=mod(.65*t+j*.5,1);ctx.globalAlpha=Math.sin(Math.PI*f);
   ctx.fillText('z',x+dir*w*.26+5*Math.sin(f*5),y-h-20*f)
  }
  ctx.restore()
 }
}
function sky(index,t,drift=0){
 const img=art[index===3?'dusk':index===4?'night':'sky'];
 const w=Math.max(W+45,H*1.55),x=W/2-w*(index===4?.544:.50)+16*Math.sin(t*.019);
 ctx.save();
 ctx.drawImage(img,Math.min(0,Math.max(W-w,x)),0,w,H+drift);
 if(index===2){ctx.fillStyle='rgba(50,83,121,.42)';ctx.fillRect(0,0,W,H)}
 if(index===5){ctx.fillStyle='#ffce8961';ctx.fillRect(0,0,W,H)}
 ctx.restore()
}
function shadow(x,y,w,h=4){
 ctx.save();ctx.fillStyle='rgba(87,43,15,.23)';polar(x,y,w,h);ctx.restore()
}
function backgroundWall(right,s){
 const edge=screen(right?328:92),width=right?W-edge:edge;
 const z=1+clamp((X-1)*.64);
 const strip=146*z,tall=680*z;
 const yy=mod(s.camera*.92,tall)-tall;
 ctx.save();ctx.beginPath();ctx.rect(right?edge:0,0,width,H);ctx.clip();
 // 每一条竖列取自不同的手绘窗户。改变排列打破纹理重复。
 for(let j=0;j<=width/strip;j++){
  const column=mod((right?2:0)+(right?j:-j),5);
  const x=right?edge+strip*j:edge-strip*(j+1);
  for(let y=yy;y<H;y+=tall){
   ctx.drawImage(art.walls,column*242+18,0,245,1254,x,y,strip+.6,tall+.65)
  }
 }
 const wash=['#fff3d124','#fff2c81c','#58678450','#ff804d3d','#151e54ab','#ffe8ab36'][s.chapter];
 ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
 // 晚上点亮各户的暖灯
 if(s.chapter===4||s.chapter===3){
  ctx.globalCompositeOperation='screen';
  for(let j=0;j<=width/strip;j++){
   const x=edge+(right?1:-1)*strip*(j+.5);
   for(let r=-5;r<10;r++){
    const y=yy+(r*.232+.15)*tall;
    if(y<-100||y>H+100||mod(j+r+(right?1:2),3)===0)continue;
    const gl=ctx.createRadialGradient(x,y,3,x,y,strip*.64);
    gl.addColorStop(0,'#ffac4889');gl.addColorStop(1,'#ffab3a00');
    ctx.fillStyle=gl;ctx.fillRect(x-strip,y-strip,strip*2,strip*2)
   }
  }
  ctx.globalCompositeOperation='source-over'
 }
 const grad=ctx.createLinearGradient(edge,0,edge+(right?1:-1)*23,0);
 grad.addColorStop(0,right?'#994e2245':'#fff9ceb0');grad.addColorStop(1,'#f9c47500');
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#60321955';ctx.fillRect(edge-(right?0:2),0,2,H);
 ctx.restore()
}
function clothes(which,x,y,w,sway){
 // 衣绳固定，越接近下摆，自由度越高。
 const [ix,iy,iw,ih]=ATLAS.garden[which],h=w*ih/iw;
 for(let j=0;j<18;j++){
  const a=j/18,b=(j+1)/18,dy=h*(b-a),left=x-w/2+a*a*sway;
  ctx.drawImage(art.garden,ix,iy+ih*a,iw,ih/18,left,y+a*h,w,dy+.38)
 }
}
function breeze(s,t){
 const b=s.rows[s.floor+1],wind=(b?Miao.windAt(b,s.time):0)/120;
 return {wave:lowMotion.matches?0:Math.sin(t*1.84)*.36+Math.sin(t*2.78+.43)*.22+wind*(.88+.31*Math.sin(t*2.63)),wind}
}
function decorations(s,t,wave){
 // 同层的晾衣绳只挂在起跳点对面的墙上，与拿鱼干的窗台错开。
 const left=screen(92),right=screen(328),night=s.chapter===3||s.chapter===4;
 const size=1+(X-1)*.18;
 for(let i=Math.max(0,s.floor-4);i<=Math.min(s.rows.length-1,s.floor+9);i++){
  const r=s.rows[i], y=base-r.y, l=r.sign>0;
  if(y<-90||y>H+95)continue;
  const edge=l?left:right;
  const kind=i%7;
 
  if(kind===2||kind===5){
   const w=103*size;
   clothes(l?4:5,edge+(l?-1:1)*34*size,y-56,w,wave*13);
  }else if(kind===0||kind===3||kind===6){
   const x=edge+(l?-1:1)*26;
   hanging(night||kind===6?6:7,x,y-58,night||kind===6?36:22,wave*.12)
  }else if(kind===1){
   const px=edge+(l?-1:1)*44*size;
   ctx.save();ctx.globalAlpha=.7;stamp('ledge',0,px+(l?-6:6),y+14,85*size,10);ctx.restore();
   stamp('garden',1,px+(l?20:-20),y+11,54*size,null,false,.023*wave)
  }
  if(X>1.35&&i%3===0){
   const extraX=(l?right:left)+(l?1:-1)*stripDistance(i);
   if(i%6===0)clothes(l?5:4,extraX,y-58,139,wave*13);
   else hanging(6,extraX,y-70,54,wave*.08)
  }
 }
 function stripDistance(i){return (i%6?267:325)*(1+.2*(X-1))}
}
function hanging(id,x,y,w,a){
 const box=ATLAS.garden[id],h=w*box[3]/box[2];
 ctx.save();ctx.translate(x,y);
 ctx.strokeStyle='#7c4a28b5';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-34);ctx.lineTo(0,3);ctx.stroke();ctx.rotate(a);
 if(id===6){ctx.shadowColor='#ffe794';ctx.shadowBlur=14}
 stamp('garden',id,0,h,w,h);
 ctx.restore()
}
function spark(x,y,r,color,rot=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=color;ctx.beginPath();
 ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*.1,-r*.09,r*.82,0);ctx.quadraticCurveTo(r*.12,r*.02,0,r);ctx.quadraticCurveTo(-r*.12,r*.1,-r*.82,0);ctx.quadraticCurveTo(-r*.12,-r*.06,0,-r);ctx.fill();ctx.restore()
}
function weather(s,t,wind){
 if(lowMotion.matches)return;
 if(s.chapter===2){
  ctx.save();ctx.strokeStyle='#ebfaff91';ctx.lineWidth=1.25;ctx.beginPath();
  for(let i=0;i<110*W/420;i++){
   const y=mod(i*193.342+t*(480+i%5*62),H+36)-20;
   const x=mod(i*61.838+y*(.04+wind*.13),W);
   ctx.moveTo(x,y);ctx.lineTo(x+.8+wind*2.3,y+8+i%9)
  }
  ctx.stroke();ctx.restore()
 }else if(s.chapter===4){
  for(let i=0;i<25;i++){
   const y=mod(i*159.3-t*7,H),x=mod(i*83+Math.cos(t+i)*6,W);
   spark(x,y,2.8+1.9*Math.sin(t*2+i),'#fff8b9')
  }
 }else{
  for(let i=0;i<(s.chapter===1?16:5)*Math.max(1,X*.69);i++){
   const y=mod(t*(20+i%5*4)+i*306,H+42)-18;
   const x=mod(i*158.5+28*Math.sin(t*.92+i*12)+y*(.25+wind*1.33),W+32)-16;
   ctx.fillStyle=i%3?'#9f9f41be':'#bd712bae';
   polar(x,y,(3+2*Math.cos(i+t*3)),1.9,t*1.8+i*7)
  }
 }
}
function snack(x,y,t,active){
 const bob=lowMotion.matches?0:Math.sin(t*3)*3;
 ctx.save();ctx.translate(x,y+bob);
 ctx.shadowBlur=12;ctx.shadowColor='#ffbf36';
 ctx.shadowOffsetY=2;
 const w=active?43:27;stamp('garden',8,0,w*.3,w);
 ctx.restore();
 if(active)for(let j=0;j<3;j++)spark(x+[-25,16,22][j],y+bob+[-1,-20,12][j],4.4+Math.sin(t*4+j),'#fff4ac')
}
function line(x,y,x2,y2,color,width=2){
 ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()
}
function disk(x,y,r,fill,stroke='#805132',lw=1.6){
 ctx.fillStyle=fill;polar(x,y,r,r);ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()
}
function sign(text,x,y,bg='#68432bee',ink='#ffefc4',size=13){
 ctx.save();ctx.font='bold '+size+'px "PingFang SC","Hiragino Sans GB","Heiti SC","Microsoft YaHei",sans-serif';
 ctx.textBaseline='middle';ctx.textAlign='center';
 const w=ctx.measureText(text).width+16,h=size+9;
 x=clamp(x,w/2+3,W-w/2-3);
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,h/2);ctx.fillStyle=bg;ctx.fill();
 ctx.lineWidth=1.2;ctx.strokeStyle='#fff1bdce';ctx.stroke();
 ctx.fillStyle=ink;ctx.fillText(text,x,y+.6);ctx.restore()
}
function ropes(s){
 for(const r of s.rows){
  const a=r.pads[0];if(!a.scale)continue;
  const n=s.rows[r.i+1],x=screen(a.x),xx=screen(n.pads[0].x),y=base-r.y,yy=base-n.y,bar=base-n.homeY-92;
  if(yy>H+80||y<0)continue;
  ctx.save();ctx.lineCap='round';
  for(const [color,w] of [['#60351e',4.2],['#f2c06a',1.9]]){
   line(x,y,x,bar,color,w);line(x,bar,xx,bar,color,w);line(xx,yy,xx,bar,color,w)
  }
  for(const ax of [x,xx]){
   disk(ax,bar,12,'#c88139');disk(ax,bar,7,'#ffe599');disk(ax,bar,2.5,'#88472a')
  }
  const hook=xx+Math.sign(x-xx)*42*X;
  line(hook,bar,hook,base-n.homeY,'#af7044',1.4);
  disk(hook,base-n.homeY,7,'#fff6af','#ac6827',2.5);
  disk(hook,yy,4,'#c75029');
  if(r.i===s.floor)sign('配重  '+V.align(s)+' / '+a.scale,screen(210),bar,V.flag(s,'衡')?'#37694e':'#805333');
  ctx.restore()
 }
}
function pad(s,r,p,t,wave){
 const a=r.pads[p],x=screen(padX(r,p,s.time)),y=base-Miao.padY(r,s.time),w=a.w*X;
 const next=r.i===s.floor+1, here=r.i===s.floor&&s.pad===p;
 const old=r.i<s.floor, rider=a.hold&&V.flag(s,a.hold)&&s.board.held.length;
 const which=a.skin, spring=[2,5].includes(which)&&here;
 const bend=spring?(s.phase==='land'?5*Math.sin(clamp((s.time-s.since)/.24)*Math.PI):s.phase==='charge'?s.power*3:0):0;
 const h=[18,26,23,30,17,25][which]*(.9+.14*X)-bend;
 const locked=next&&V.blocked(s,a),focus=next&&s.hit?.p===p&&V.assisted(s);
 const yPad=y+(which===3?h*.78:h);
 if(y<43||old&&a.break||old&&V.next(s)?.h<0)return;
 ctx.save();
 const alpha=y<153?ease((y-43)/110):1;
 ctx.globalAlpha=alpha*(here||next||rider?1:old?.49:.81);
 if(a.swing||a.lift){
   const top=base-r.homeY-(a.lift?114:90),anchor=screen(a.x);
   const bar=a.lift?w*.37:w*.29;
   line(anchor-bar-7,top,anchor+bar+7,top,'#71452c',3.5);
   for(const j of [-1,1]){
    line(anchor+bar*j,top,x+w*.31*j,y+3,'#754726',2.6);
    line(anchor+bar*j-1,top,x+w*.31*j-1,y+3,'#ebbc72',1);
    disk(anchor+bar*j,top,4.5,'#de9a48')
   }
   line(screen(92),top-12,anchor-bar,top,'#865333b8',1.9);
   line(screen(328),top-12,anchor+bar,top,'#865333b8',1.9);
   if(a.lift){
    ctx.setLineDash([3,5]);line(x+r.sign*w*.45,base-r.homeY-a.lift,x+r.sign*w*.45,base-r.homeY+a.lift,'#ffe393',2);
    ctx.setLineDash([])
   }
 }else if(!p&&!a.amp&&r.i>0&&Math.min(a.x,420-a.x)-a.w*.5>92){
  const wall=screen(r.sign===1?328:92),tip=x+r.sign*w*.35;
  line(wall,y+33,tip,y+9,'#784831',5);
  line(wall,y+31,tip,y+7,'#dd9559',2.4);
  line(wall,y+9,tip,y+9,'#865636',6);
  line(wall,y+7,tip,y+7,'#d9a669',3.5)
 }else if(p&&!a.down){
   for(const dx of [-w*.38,w*.38]){
    line(x+dx,y+6,x+dx,y-65,'#825128',2.2);
    line(x+dx,y-65,screen(dx<0?84:336),y-98,'#825128',1.7)
   }
 }else if(a.amp){
   ctx.setLineDash([4,4]);line(screen(a.x-a.amp)-w/2,y+8,screen(a.x+a.amp)+w/2,y+8,'#865333ad');ctx.setLineDash([])
 }
 if(a.moon&&s.who!==5&&!here){ctx.globalAlpha*=.27;for(let k=0;k<5;k++)spark(x+w*(k-2)/5,y-12+6*Math.sin(t+k),6,'#fff9c4')}
 ctx.shadowOffsetY=3;ctx.shadowBlur=focus?19:3;ctx.shadowColor=focus?s.hit.perfect?'#ffc22c':'#6efa8b':'#56311e66';
 stamp('ledge',which,x,yPad+bend-2,w,h);
 ctx.shadowColor='transparent';ctx.shadowBlur=0;
 if(a.moon)ctx.globalAlpha=alpha;
 if(a.break){
   for(let i=0;i<3;i++){
    let q=x+w*(i-1)*.28;
    line(q,y,q+5,y+9,'#734627');line(q+5,y+9,q-2,y+13,'#734627');line(q-2,y+13,q+1,y+20,'#734627')
   }
   const gap=V.fragTime(s);
   if(here&&gap&&s.phase!=='jump')line(x-w*.44,y+2,x-w*.44+w*.88*clamp(1-(s.time-s.sinceLand)/gap),y+2,'#ff8a57',4)
 }
 if(a.ice){
  for(let k=0;k<3;k++)spark(x+w*(k-1)*.3,y+4,3+2*Math.sin(t*2+k),'#ddffff');
 }
 if(a.air){
  for(let k=0;k<5;k++){
   const u=mod(t*1.2+k*.33,1),xx=x+(k-2)*w*.19+Math.sin(u*8)*4;
   line(xx,y-u*68,xx-1,y-17-u*68,'#fffce6e0',2.4)
  }
 }
 if(a.shutter&&!here){
  const open=Miao.opened(r,a,s.time);
  const ww=(open?.14:.5)*w;
  for(let j of [-1,1]){
   const xx=x+j*(w*.48-ww*.5);ctx.fillStyle='#c76649';ctx.strokeStyle='#874329';
   ctx.beginPath();ctx.roundRect(xx-ww/2,y-67,ww,65,4);ctx.fill();ctx.stroke();
   line(xx,y-62,xx-1,y-7,'#f7a57e',3);
  }
 }
 if(a.push){
   const tx=x+w*.36*a.target,xx=x+(here?s.board.rolled:old?a.target:0)*w*.36;
   const lit=V.flag(s,a.push);
   ctx.fillStyle=lit?'#a0ea88':'#f8ce56';polar(tx,y,19,5);ctx.strokeStyle='#8f502d';ctx.lineWidth=1.7;ctx.stroke();
   if(!lit){
    const h=y-18;disk(tx,h,13,'#ffdf98','#fffad2',1.5);
    for(let i=0;i<5;i++){ctx.fillStyle='#bd522c';const a=tau*i/5;polar(tx+Math.sin(a)*5,h-Math.cos(a)*5,3.25,4.2,a)}
    disk(tx,h,3.2,'#fff1b3','#a55c26',.8);
   }
   if(!here||s.board.rolled)stamp(a.push==='盆'?'garden':'props',a.push==='盆'?0:3,xx,y-1,38);
 }else if(a.scale&&here&&s.board.pot)stamp('garden',0,x+r.sign*w*.35,y,34);
 if(a.hold){
   const on=V.flag(s,a.hold);
   ctx.fillStyle=on?'#92d89c':'#ffc765';polar(x,y,31,6);
   if(rider&&!here)rest(s.board.held[a.hold==='乙'?1:0]??0,x,y,-r.sign,false,.65,t);
   if(!old)sign((on?'已留守':'爪印')+(a.mass?' · '+a.mass+' 格':''),x,y+18,on?'#43714a':'#955534')
 }
 if(a.record||a.twin){
  const sun=a.twin&&!p;
  ctx.beginPath();ctx.ellipse(x,y,w*.42,9,0,0,tau);ctx.lineWidth=3;ctx.strokeStyle=sun?'#ffc754':'#b0eeff';ctx.stroke();
  if(!old)sign(a.record?'月影起点':sun?'太阳':'月亮',x,y+19,sun?'#b76617':'#40577f')
 }
 if(a.bells&&!old){
   for(let k=0;k<3;k++)hanging(7,x+(k-1)*31,y-130+(k===1?-5:0),17,.17*Math.sin(t*2+k));
 }
 if(a.lamps&&!old){
   const lights=here?s.board.lit:a.lamps;
   for(let i=0;i<lights.length;i++){
    ctx.save();ctx.globalAlpha*=lights[i]?1:.38;hanging(6,x+(i-(lights.length-1)*.5)*28,y-128,23,.1*wave);ctx.restore()
   }
 }
 if(!here&&!old){
  if(a.end)stamp('garden',9,x+w*(a.fish?-.31:0),y-1,50);
  if(a.guest!=null){animal(a.guest,x,y-1,-r.sign,0,.68);spark(x+19,y-45,6,'#ffe981')}
  else if(a.prop!=null)stamp('garden',a.prop,x,y,59);
  else if(a.bell)stamp('garden',7,x,y-4,20,null,false,.06*wave);
  else if(a.token)sign(a.token,x,y-34,'#925735');
  else if(a.story&&!a.fish)stamp('garden',11,x,y-1,37);
  else if(!p&&!a.amp&&![3,4,5].includes(which)&&w>=99&&!a.scale&&!a.push&&!a.hold&&!a.bells&&!a.lamps&&!a.shutter&&!a.record&&!a.pan&&!a.air&&!a.twin){
   const px=x+r.sign*(w*.5-19),flower=[1,0,3,2,1][r.i%5];
   stamp('garden',flower,px,y+(flower===1?5:1),34,null,false,.038*wave)
  }
  if(a.fish&&!s.run.fish.includes(r.i))snack(x+(a.end?14:0),y-(next?37:29),t+r.i,next);
  if(a.trail){
   ctx.save();ctx.translate(x-(a.fish?26:0),y-18);ctx.rotate(-.31);
   ctx.fillStyle='#6b4636';polar(0,0,6,4.8);
   for(const [tx,ty] of [[-7,-5],[-3,-9],[3,-9],[7,-5]])polar(tx,ty,2.4,3);
   ctx.restore()
  }
  if(a.story&&!s.run.tale)spark(x+23,y-50,8,'#ffeda5')
 }
 if(next){
  ctx.lineCap='round';
  if(focus)line(x-w*.46,y,x+w*.46,y,s.hit.perfect?'#fff5a9':'#7cffa8',4);
  if(!a.hold&&!a.twin&&!a.record){
   let tag=a.need!=null?Miao.creatures[a.need].kind:a.shutter?locked?'等窗开':'窗已开':a.gate&&locked?'待开启':a.down?'往下跳':a.break?'易碎':a.air?'上升气流':a.ice?'湿滑':a.story?'纪念物':a.end?'终点':'';
   if(tag)sign(tag,x,y+19,locked?'#955035ed':'#3f664deb');
   else {
    ctx.fillStyle='#ffedab';ctx.strokeStyle='#a46c3b';ctx.lineWidth=1.2;ctx.beginPath();
    ctx.moveTo(x-6,y+3);ctx.lineTo(x+6,y+3);ctx.lineTo(x,y+10);ctx.closePath();ctx.fill();ctx.stroke()
   }
  }
  if(!a.fish&&!a.hold&&!a.guest&&!a.twin&&!a.token&&!a.end&&!a.lamps&&!a.push&&!a.bells&&!a.shutter&&!a.story&&!a.bell&&!a.air){
   const yy=y-20+3*Math.sin(t*3);
   ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-7,yy-4);ctx.lineTo(x,yy+2);ctx.lineTo(x+7,yy-4);
   ctx.lineWidth=6;ctx.strokeStyle='#88531ecc';ctx.stroke();ctx.lineWidth=3.8;ctx.strokeStyle='#fff1a3';ctx.stroke()
  }
 }
 ctx.restore()
}
function reflection(s,t){
 const e=s.board.echo;
 if(!e?.play)return;
 const i=s.floor-e.from;
 if(i<0||i>e.len)return;
 const r=V.row(s),n=V.next(s);
 let x=padX(r,e.path[i],s.time),y=r.y,frame=0;
 if(n&&i<e.len&&s.phase==='jump'){
  const u=clamp((s.time-s.since)/((s.jump.t-s.since)+(s.landing.duration||.82)));
  x=mix(x,padX(n,e.path[i+1],s.time),u);
  y=mix(y,n.y,u)+Math.sin(Math.PI*u)*117;frame=u<.5?2:3
 }else if(s.pad===e.path[i])x+=-r.sign*36;
 ctx.save();ctx.globalAlpha=.64;ctx.shadowColor='#97ecff';ctx.shadowBlur=13;
 animal(5,screen(x),base-y-1,n?.sign||1,frame,.87);
 ctx.restore();
 if(s.phase==='idle'&&i<e.len&&n?.pads[e.path[i+1]]?.twin)sign('影',screen(padX(n,e.path[i+1],s.time)),base-n.y-65,'#40577f')
}
function guide(s,t){
 const row=s.rows[s.floor+1];if(!row||s.phase!=='idle'&&s.phase!=='charge')return;
 const example=s.phase==='idle';
 const initial=s.soft||s.mode==="story"&&s.level.id<=3&&s.floor===0;
 if(example&&!initial)return;
 const aim=example?launch(s.rows,s.floor,s.pad,s.who,targetPower(s.rows,s.floor,s.pad,s.who,s.time,0,V.drift(s)),s.time,V.drift(s)):s.preview;
 if(!aim)return;
 const hit=example?predict(aim,row):s.hit;
 const total=hit.duration??(aim.vy/aim.g*1.28);
 const len=Math.ceil(Math.max(9,Math.abs(position(aim,total).x-aim.x)*X/12));
 const showAll=V.assisted(s);if(!showAll&&s.level.id>5)return;
 ctx.save();
 ctx.fillStyle=example||!showAll?'#fffbe1':hit.p>=0?(hit.perfect?'#ffeb62':'#b0ffb9'):'#fffce7';
 ctx.shadowColor='#703b13ba';ctx.shadowBlur=2.6;
 for(let i=1;i<len;i++){
  const f=(i+mod(t*2,1))/len;
  if(f<.13||(!showAll&&f>.54))continue;
  const p=position(aim,total*f);const r=example?2.55:2.9;
  polar(screen(p.x),base-p.y-4*(1-f),r,r)
 }
 if(!example&&showAll&&hit.duration!==null){
  ctx.lineWidth=2.6;ctx.strokeStyle=ctx.fillStyle;ctx.beginPath();ctx.ellipse(screen(hit.x),base-Miao.padY(row,aim.t+hit.duration)-2,10,4,0,0,tau);ctx.stroke()
 }
 ctx.restore()
}
function actor(s,t){
 let x=padX(s.rows[s.floor],s.pad,s.time)+V.drift(s),y=Miao.padY(V.row(s),s.time);
 let dir=s.rows[s.floor+1]?.sign||-1,frame=0,roll=0;
 const age=s.time-s.since;
 if(s.phase==='charge')frame=1;
 if(s.phase==='jump'){
   const d=s.time-s.jump.t,p=position(s.jump,d);x=p.x;y=p.y;
   frame=d<s.jump.vy/s.jump.g?2:3;
   if(s.who===2&&d<.29)frame=Math.floor(d*13)%2===0?2:3
 }else if(s.phase==='land'){
   x+=s.offset*(1-ease(age/.26));
   if(age<.14){dir=s.rows[s.floor].sign;frame=1}
   if(age>.12&&age<.29)y+=Math.sin((age-.12)*Math.PI/.17)*4
 }else if(s.phase==='idle'&&!lowMotion.matches){roll=Math.sin(t*2.8)*.016*dir}
 const spring=[2,5].includes(s.rows[s.floor].pads[s.pad].skin);
 const shift=spring?(s.phase==='land'?5*Math.sin(clamp(age/.24)*Math.PI):s.phase==='charge'?s.power*3:0):0;
 const px=screen(x),py=base-y+shift;
 if(s.phase!=='jump')shadow(px,py,29,4);
 ctx.save();
 if(s.phase==='return')ctx.globalAlpha=clamp(age/.21);
 // 降落后和换人时有一小团纸屑，精灵由独立的预备、腾空、着陆帧构成。
 if(s.phase==='idle'&&age>13&&mod(age-13,21)<5&&!lowMotion.matches)rest(s.who,px,py,dir,true,1,t);
 else if(s.phase==='return')rest(s.who,px,py,dir,true,.94,t);
 else animal(s.who,px,py,dir,frame,1.08+.10*(X-1),roll);
 if(V.here(s).push&&s.phase!=='jump'&&s.board.rolled===0)stamp(V.here(s).push==='盆'?'garden':'props',V.here(s).push==='盆'?0:3,px+dir*23,py,39);
 ctx.restore()
}
function powerDial(s){
 if(s.phase!=='charge')return;
 const edge=padX(s.rows[s.floor],s.pad,s.time);
 const width=86,x=clamp(screen(edge),52,W-52)-width/2,y=base-Miao.padY(V.row(s),s.time)+34;
 ctx.save();
 ctx.lineCap='round';ctx.strokeStyle='#684222cf';ctx.lineWidth=10;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+width,y);ctx.stroke();
 ctx.lineWidth=5;ctx.strokeStyle=V.assisted(s)&&s.hit?.p>=0?'#acfaac':'#ffcc67';
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+s.power*width,y);ctx.stroke();
 ctx.fillStyle='#fff8e3';polar(x+s.power*width,y,4,4);ctx.restore()
}
function fx(s){
 for(const f of s.fx){
  let u=(s.time-f.start)/f.life;if(u<0||u>1)continue;
  ctx.save();ctx.globalAlpha=1-u*u;
  const x=screen(f.x)+u*f.dx,y=base-f.y-u*f.dy+u*u*f.gravity;
  if(f.text){
   ctx.font='bold 20px "PingFang SC","Hiragino Sans GB","Heiti SC","Microsoft YaHei",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#6c3a20d9';ctx.lineJoin='round';ctx.textAlign='center';ctx.strokeText(f.text,x,y);ctx.fillStyle='#fff3ae';ctx.fillText(f.text,x,y)
  }else spark(x,y,6*(1-u*.65),f.color,u*3)
  ctx.restore()
 }
}
function draw(s){
 const t=lowMotion.matches?0:s.time;
 base=floorScreen+s.camera-(V.next(s)?.h<0?87:0);
 const f=ease((s.time-s.skySince)/.68);
 if(f<1&&s.skyFrom!==s.chapter){
  sky(s.skyFrom,t,0);ctx.save();ctx.globalAlpha=f;sky(s.chapter,t,0);ctx.restore()
 }else sky(s.chapter,t,0);
 backgroundWall(false,s);backgroundWall(true,s);
 const {wave,wind}=breeze(s,t);
 decorations(s,t,wave);
 weather(s,t,wind);ropes(s);
 for(let i=Math.min(s.rows.length-1,s.floor+Math.ceil(H/104));i>=Math.max(0,s.floor-5);i--){
   const row=s.rows[i],py=base-row.y;
   if(i>s.floor+1&&(V.next(s)?.h<0||row.h<0||s.rows.slice(s.floor+1,i).some(r=>r.h<0)))continue;
   if(py<-18||py>H+90)continue;
   for(let p=0;p<row.pads.length;p++)pad(s,row,p,t,wave)
 }
 guide(s,t);reflection(s,t);actor(s,t);powerDial(s);fx(s);
 if(V.timeLimit(s)&&s.started){
  const level=H*(.87+.2*clamp(s.left/s.level.clock));
  ctx.save();
  for(const k of [0,1]){
   ctx.fillStyle=k?'#609abb91':'#ace6f6aa';ctx.beginPath();ctx.moveTo(0,H);
   for(let x=0;x<W+15;x+=10)ctx.lineTo(x,level+k*10+6*Math.sin(x*.041+k*2+t*2.7));
   ctx.lineTo(W,H);ctx.fill()
  }
  ctx.restore()
 }
}
function room(s,t){
 if(lowMotion.matches)t=0;
 const D=roomW/420,aspect=H/roomW;
 hits=[];
 if(roomX>0){
  const w=Math.max(W,H*1.7);
  ctx.drawImage(art.sky,(W-w)/2,0,w,H);
  ctx.fillStyle='#47261340';ctx.fillRect(0,0,W,H)
 }
 ctx.save();ctx.translate(roomX,0);ctx.scale(D,D);
 const h=420*aspect;
 const rank=V.count(s.save),film=s.finale,elapsed=film?s.wallTime-film.since:0;
 const twilight=film?clamp(1-elapsed/7):s.save.theme?1:0;
 ctx.shadowColor='#46210f75';ctx.shadowBlur=28;
 ctx.drawImage(art.room,0,0,420,h);ctx.shadowColor='transparent';ctx.shadowBlur=0;
 if(rank>=10){
  const colors=['#dc8169','#e5b957','#749b8b','#fdf3cf','#d9774d'];
  ctx.save();
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(20,h*.081);ctx.quadraticCurveTo(196,h*.192,400,h*.081);ctx.strokeStyle='#754026';ctx.lineWidth=1.75;ctx.stroke();
  for(let j=0;j<15;j++){
    const u=(j+.65)/15.3,xx=mix(mix(20,196,u),mix(196,400,u),u),yy=(.081+.222*u*(1-u))*h;
    ctx.save();ctx.translate(xx,yy);ctx.rotate(.45*(.5-u)+Math.sin(t*1.4+j)*.06);
    ctx.fillStyle=colors[j%colors.length];ctx.strokeStyle='#945e3f77';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.lineTo(0,18+j%3*2);ctx.closePath();ctx.fill();ctx.stroke();
    line(-8,2,8,2,'#fff3d09e',1);
    if(j%3===1)spark(0,7,3.4,'#ffefbd');
    ctx.restore()
  }
  ctx.restore()
 }
 if(twilight){
  ctx.save();ctx.globalAlpha=twilight;
  const dim=ctx.createLinearGradient(0,0,0,h*.88);
  dim.addColorStop(0,'#1b174f97');dim.addColorStop(.53,'#c65a6b63');dim.addColorStop(1,'#6f425a33');
  ctx.fillStyle=dim;ctx.fillRect(0,0,420,h);
  ctx.beginPath();ctx.rect(131,h*.201,164,h*.25);ctx.clip();
  const glow=ctx.createRadialGradient(194,h*.34,2,194,h*.34,93);
  glow.addColorStop(0,'#ffd178ef');glow.addColorStop(1,'#f7796600');
  ctx.fillStyle=glow;ctx.fillRect(100,h*.16,214,h*.32);
  ctx.fillStyle='#fff1bf';polar(194,h*.34,14,14);
  ctx.restore()
 }
 if(rank>=45){
  const lampY=h*.235;
  ctx.save();ctx.globalCompositeOperation='screen';
  const gl=ctx.createRadialGradient(361,lampY+32,2,361,lampY+32,99);
  gl.addColorStop(0,'#ffa948ed');gl.addColorStop(1,'#f9a14400');
  ctx.fillStyle=gl;ctx.fillRect(249,lampY-78,250,250);ctx.restore();
  hanging(6,361,lampY,40,.042*Math.sin(t*1.7))
 }
 const things=[[83,.674,43],[276,.672,94],[264,.56,39],[363,.71,90],[153,.698,97],[212,.682,52],[49,.644,68],[333,.887,50]];
 const furniture=n=>{
   if(!s.save.shown.includes(n))return;
   let [x,f,w]=things[n];
   if(n===2&&!s.save.shown.includes(1)){x=278;f=.67}
   if(n===2&&s.save.shown.includes(1))f=.672-58/h;
   if(n===6)f=.65-28/h;
   shadow(x,h*f,w*.42);stamp('props',n+4,x,h*f,w)
 };
 [6,1,2,3,5,0,4,7].forEach(furniture);
 if(s.save.chimes.length){
  for(const [j,n] of s.save.chimes.entries()){
    const cy=h*.255+Math.sin(j*2)*9;
    hanging(7,95+j*25,cy,16,Math.sin(t*2+j)*.12)
  }
 }
 const nest=[[0,3,172,.825,26],[1,0,235,.836,37],[2,9,338,.486,46],[3,2,386,.844,30],[4,1,55,.835,55],[5,10,90,.899,57]];
 const spots=[[94,.756,1,.92],[225,.767,-1,.89],[251,.484,-1,.8],[337,.794,-1,.86],[142,.865,1,.75],[260,.892,-1,.83]];
 for(const [id,key,x,f,w] of nest){
  if(!s.save.crew.includes(id)||id===0&&!s.save.complete)continue;
  shadow(x,f*h,w*.41);stamp(id===2||id===5?'garden':'props',key,x,f*h,w)
 }
 for(const id of [2,0,1,3,4,5]){
  if(!s.save.crew.includes(id))continue;
  const seq=[0,1,2,4,3,5].indexOf(id);
  const phase=elapsed-(.75+seq*1.07);
  if(film&&phase<0)continue;
  const [x0,f,dir,size]=spots[id],diff=film?phase:s.pet===id?s.wallTime-s.petStart:(s.pet>=0&&rank>=20?s.wallTime-s.petStart-.10*seq:100);
  let x=x0+Math.sin(t*.62+id)*4,y=h*f,frame=0;
  if(film){
    const u=ease(phase/.62);
    x+=dir*(u-1)*75;y-=Math.sin(Math.PI*u)*29
   }
  if(diff>=0&&diff<.7){
   const q=clamp(diff/.52);y-=Math.sin(q*Math.PI)*23;
   frame=diff<.14?1:diff<.31?2:diff<.48?3:0;
   ctx.font='26px serif';ctx.fillStyle='#d9563f';ctx.fillText('♥',x-3,y-size*74-diff*30)
   }
  shadow(x,h*f,size*30);
  if(diff>=0&&diff<1.18)animal(id,x,y,dir,frame,size,Math.sin(2*t+id)*.017);
  else rest(id,x,y,dir,mod(t+id*4.6,16)>9.5,size,t);
  hits.push({id,x:roomX+x*D,y:D*(h*f-27),r:Math.max(D*40,31/S)})
 }
 if(rank>=90&&(!film||elapsed>6.2)){
  for(let i=0;i<27;i++){
   const x=31+mod(i*73,360),y=h*(.12+.48*mod(i*.618,1));
   spark(x,y,3.7+1.9*Math.sin(t*2+i*3),'#fff5b4',.15*Math.sin(i+t))
  }
 }
 if(!lowMotion.matches){
  for(let i=0;i<35;i++){
   ctx.fillStyle='rgba(255,253,210,'+(.33+.28*Math.sin(t+i*2))+')';
   polar(mod(i*61.2+Math.cos(i+t*.33)*19,420),mod(i*133-t*6,h),1.3,1.3)
  }
 }
 ctx.restore()
}
resize();
function postcard(s){
  const img=document.createElement('canvas'),c=img.getContext('2d');
  img.width=1080;img.height=1790;
  c.fillStyle='#fff2d9';c.fillRect(0,0,img.width,img.height);
  const scale=canvas.width/W;
  // 取中央小屋，保留全家福和上方的窗户，不带操作按钮。
  c.drawImage(canvas,roomX*scale,H*.085*scale,roomW*scale,H*.858*scale,38,40,1004,1510);
  c.drawImage(art.brand,339,77,402,134);
  c.textAlign='center';
  c.fillStyle='#5f3924';
  c.font='bold 58px STKaiti,KaiTi,serif';c.fillText(V.count(s.save)===90?'一 屋 星 光':s.save.theme?'暮 色 小 屋':'向 阳 小 屋',540,1647);
  c.font='500 34px "PingFang SC","Hiragino Sans GB","Heiti SC","Microsoft YaHei",sans-serif';c.fillStyle='#98683e';
  c.fillText(s.save.crew.length+' 位小伙伴    ·    '+s.save.chimes.length+' 只风铃    ·    星星 '+V.count(s.save)+' 颗',540,1724);
  return img.toDataURL('image/jpeg',.94)
}
return {resize,draw,room,postcard,icon,spriteFor,hit:(x,y)=>hits.find(e=>Math.hypot(x/S-e.x,y/S-e.y)<e.r)?.id}
}
