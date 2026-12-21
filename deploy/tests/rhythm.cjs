'use strict';
// 只对比物理，不让谜题和角色限制影响“固定时长能跳多远”的统计。
// 每一跳都从外侧主窗独立起步，用橘猫。每个窗台取 200 个不同的释放时刻。
const D=require('../src/levels'),M=require('../src/engine');
function benchmark(ms,times=200){
 let total=0,all=0,any=0,hits=0,longest=0;
 const arr=[];
 for(let n=1;n<=30;n++){
  const rows=D.makeRows(D.L[n]);let streak=0;
  for(let i=0;i<rows.length-1;i++){
   let main=0,ok=0;
   for(let k=0;k<times;k++){
    const power=M.chargePower(ms/1000,M.chargePeriod(0,n,0));
    const h=M.predict(M.launch(rows,i,0,0,power,k*.1),rows[i+1]);
    main+=h.p===0;ok+=h.p>=0
   }
   total++;all+=main===times;any+=ok===times;hits+=ok/times;
   streak=ok===times?streak+1:0;longest=Math.max(longest,streak);
   arr.push({n,main,ok})
  }
 }
 return {ms,total,all,any,hits:Math.round(hits*10)/10,longest}
}
if(require.main===module){
 let best={any:-1};
 for(let ms=200;ms<=1460;ms+=10){
  const row=benchmark(ms,30);if(row.any>best.any)best=row
 }
 console.log(benchmark(800),benchmark(best.ms))
}
module.exports={benchmark};
