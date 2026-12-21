// 轻量原创合成音效，不请求网络，也不自动开始播放。
function soundBox(state){
 let ac,bus,beat=0,until=0,musicBus;
 const enable=()=>{
  try{
   if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    bus=ac.createGain();bus.gain.value=.45;bus.connect(ac.destination);
    musicBus=ac.createGain();musicBus.gain.value=state.music?1:0;musicBus.connect(bus);
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
   musicBus.gain.setTargetAtTime(state.music?1:0,ac.currentTime,.045)
  }catch{}
 };
 function tone(f,duration,gain=.07,offset=0,slide=1,type='sine',music=false){
  if(!ac||(!state.volume&&!music))return;
  const at=ac.currentTime+offset,osc=ac.createOscillator(),g=ac.createGain();
  osc.type=type;osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(f*slide,at+duration*.65);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+.018);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(g);g.connect(music?musicBus:bus);osc.start(at);osc.stop(at+duration+.015)
 }
 function play(name,n=0){
  if(!state.volume)return;
  if(name==='charge')tone(286,.21,.095,0,1.24);
  if(name==='aim')tone(784,.16,.048,0,1.02);
  if(name==='jump'){tone(292+n*30,.29,.13,0,2.1);tone(505+n*20,.17,.04,.08,1.7)}
  if(name==='boost'){tone(535,.29,.11,0,1.7)}
  if(name==='miss'){tone(340,.35,.07,0,.65);tone(225,.32,.08,.16,.7)}
  if(name==='good'){tone(659,.46,.13);tone(988,.7,.105,.12)}
  if(name==='land'){tone(178,.17,.17,0,.5,'triangle');tone(520,.34,.11,.06)}
  if(name==='bell'){tone(1175,1.28,.09);tone(1568,1.37,.07,.14);tone(1976,1.4,.06,.26)}
  if(name==='reward')[523,659,784,1046,1318].forEach((f,i)=>tone(f,.85,.12,i*.125));
  if(name==='swap'){tone(440+n*64,.29,.12,0,1.14);tone(660+n*64,.4,.09,.09)}
  if(name==='note'){const f=[0,659.25,880,1174.66][n];tone(f,.89,.17);tone(f*2,.38,.044,.015)}
  if(name==='click')tone(486,.18,.12,0,1.04)
 }
 // 五声音阶的小节，长空拍让跳跃的提示音保持清楚。
 const tune=[4,6,7,-1,9,-1,7,6,4,2,-1,0,-1,2,4,-1,7,-1,9,11,9,7,-1,4,6,7,4,2,0,-1,-1,-1];
 function tick(){
  if(!ac||!state.music||ac.state!=='running'||ac.currentTime<until)return;
  until=ac.currentTime+.49;
  const i=beat++%32,n=tune[i],hz=k=>261.626*Math.pow(2,k/12);
  if(n>=0){tone(hz(n+12),1.95,.047,0,1,'sine',true);tone(hz(n+24),.95,.009,0,1,'sine',true)}
  if(i%4===0){const root=[0,-3,-5,-5,0,-3,-5,-7][i/4];tone(hz(root-12),2.8,.065,0,1,'sine',true);tone(hz(root+7),1.65,.03,.24,1,'sine',true)}
 }
 function hush(){try{if(ac&&ac.state==='running')ac.suspend().catch(()=>{})}catch{}}
 return {enable,play,tick,hush}
}
