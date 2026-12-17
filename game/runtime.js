// Track submitted triangles, not fragments that survive depth testing.
const meter={calls:0,tri:0,frames:0,cpu:0,elapsed:0,peak:0,slow:0,fast:0,hold:0,load:0,auto:false};
try {meter.auto=localStorage.kestrelAuto==='1';$('monitor').checked=localStorage.kestrelStats==='1'}catch{}
function showMeter(){
 $('telemetry').hidden=!$('monitor').checked;
 try{localStorage.kestrelStats=Number($('monitor').checked)}catch{}
}
$('monitor').onchange=showMeter;showMeter();
addEventListener('keydown',e=>{
 if(e.code==='KeyI'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   $('monitor').checked=!$('monitor').checked;showMeter()
 }
});
function observeFrame(dt){
 const m=meter;
 if(dt>0&&dt<1){
   m.frames++;m.elapsed+=dt;m.peak=Math.max(m.peak,dt);
   if(m.elapsed>.65){
     const fps=m.frames/m.elapsed;
     if(!$('telemetry').hidden)$('telemetry').textContent=Math.round(fps)+' FPS   '+(m.peak*1000).toFixed(1)+' ms peak\n'+m.calls+' draws   '+Math.round(m.tri/1000)+'k tris\n'+canvas.width+' × '+canvas.height+'   '+m.cpu.toFixed(1)+' ms CPU';
     if(m.auto&&state==='playing'){
       m.hold-=m.elapsed;
       m.slow=fps<51?m.slow+m.elapsed:0;
       m.fast=fps>58?m.fast+m.elapsed:0;
       if(m.hold<=0&&(m.slow>2.6||m.fast>9)){
         const old=ratio;
         if(m.slow){
           if(m.cpu>12&&m.load<2)m.load++;
           else ratio=Math.max(.64,ratio*.88)
         }else if(m.load)m.load--;else ratio=Math.min(1,ratio+.06);
         if(old!==ratio)resize();
         m.hold=7;m.fast=m.slow=0
       }
     }
     m.peak=m.elapsed=m.frames=0
   }
 }
 m.tri=m.calls=0
}
function markQuality(){
 $('presetAuto').setAttribute('aria-pressed',String(meter.auto));
 if(meter.auto){
   $('quality').textContent='Auto';
   for(let i=0;i<3;i++)$('preset'+i).setAttribute('aria-pressed','false')
 }
 try{localStorage.kestrelAuto=Number(meter.auto)}catch{}
}
$('presetAuto').onclick=()=>{setPreset(1);meter.auto=true;markQuality()};
