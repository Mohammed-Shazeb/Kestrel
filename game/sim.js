const tick=1/120,prevP={},prevR={};
let debt=0,simOwner=null,lastStep=0;
function clearInterpolation(){debt=0;simOwner=null;prevP.x=prevR.theta=undefined;wake.reset()}
function simulate(seconds,isStory){
 // Share all existing action and collision code without mutating physical
 // key states. A phase change may intentionally replace held during a step.
 if(!padControl.keys)return advancePhysics(seconds,isStory);
 const input=held,combined=Object.assign(Object.create(input),padControl.keys);
 held=combined;
 try{return advancePhysics(seconds,isStory)}
 finally{if(held===combined)held=input}
}
function advancePhysics(seconds,isStory){
  if(simOwner!==p){simOwner=p;prevP.x=prevR.theta=undefined;debt=0}
  const main=p,a=arc;
  debt=Math.min(debt+seconds,tick*12);
  let steps=0;
  while(debt+1e-9>=tick&&p===main&&state==='playing'&&(!a||a===arc&&!a.paused&&a.phase!=='dead')){
    prevP.x=p.x;prevP.y=p.y;prevP.z=p.z;
    if(route){prevR.x=route.x;prevR.z=route.z;prevR.theta=route.theta}
    if(a){for(const m of [a.hero,...a.enemies]){m.px=m.x;m.pz=m.z}}
    debt-=tick;time+=tick;steps++;
    if(isStory)arcStep(tick);
    else {physics(tick);if(call)missionStep(tick)}
  }
  lastStep=steps*tick;
  if(steps)gameAudio.frame(lastStep);
}
function displayFrame(dt,story,render){
 const valid=simOwner===p&&prevP.x!==undefined,f=clamp(debt/tick);
 const px=p.x,py=p.y,pz=p.z,r=route,rx=r?.x,rz=r?.z,rt=r?.theta;
 const list=inArena()?[arc.hero,...arc.enemies]:null;
 if(valid&&!list){
   p.x=mix(prevP.x,px,f);p.y=mix(prevP.y,py,f);p.z=mix(prevP.z,pz,f);
   if(r&&prevR.theta!=null){
     r.x=mix(prevR.x,rx,f);r.z=mix(prevR.z,rz,f);
     r.theta=rt-(1-f)*Math.atan2(sin(rt-prevR.theta),cos(rt-prevR.theta));placeCab()
   }
 }
 if(list&&valid)for(const m of list){
   m.realX=m.x;m.realZ=m.z;
   if(m.px!=null){m.x=mix(m.px,m.x,f);m.z=mix(m.pz,m.z,f)}
 }
 try{if(story)arcCamera(dt);else camera(dt);render()}
 finally{
   p.x=px;p.y=py;p.z=pz;
   if(r){r.x=rx;r.z=rz;r.theta=rt;placeCab()}
   if(list&&valid)for(const m of list){m.x=m.realX;m.z=m.realZ}
 }
}
function syncPlayer(){heroIndex=runner;isNight=theme===2}
function adaptiveTick(real){
 if(meter.auto)return;
 if(real>.025&&real<.48)sluggish++;else sluggish=Math.max(0,sluggish-1);
 if(tier<2&&sluggish>32&&ratio>(tier?.75:.67)){ratio=Math.max(tier?.75:.67,ratio*.87);sluggish=0;resize()}
}
function loop(now){
 let real=(now-last)/1000;last=now;
 const dt=Math.min(.1,Math.max(0,real||.016));syncPlayer();
 requestAnimationFrame(loop);
 padControl.poll(dt,now);
 if(mapOpen||optionsOpen||document.hidden)return;
 observeFrame(real);
 const begin=performance.now();
 try{
 if(arc){arcFrame(dt,real);return}
 if(state==='paused'||state==='result')return;
 const slow=!route&&held.KeyQ?.34:1;
 if(state==='playing'){
   if(route)p.shock=Math.max(0,(p.shock||0)-dt*2.5);
   simulate(dt*slow,false);
   if(state==='result')return;
   streetTick();
   if(call&&now-lastHud>70)drawStatus();
   $('charge').hidden=!(rope&&rope.age>.19&&!watching&&!clean);
   if(rope&&!$('charge').hidden){
     let age=(p.z-rope.z)/Math.max(20,p.v),phase=route&&linePhase(route,rope);
     let hot=phase?phase.quality>.38&&!rope.corner:age>.105&&age<.52;
     $('charge').classList.toggle('hot',hot);
     $('timing').textContent=hot?(rope.reel?'LAUNCH':'RELEASE'):(phase?phase.angle<.16:age<.105)?'HOLD':'LET GO';
     $('bar').style.transform='scaleX('+clamp(1+(p.z-rope.z-.1*p.v)/(rope.reach+.1*p.v))+')'
   }
   if(now-lastHud>90){
     lastHud=now;
     let stateLabel=route?(route.carried?'RIDING':route.water?'SWIM':route.zip?'ZIP':route.perched?'PERCH':route.wall>.4?'CLIMB':ground?(p.v<.33?'IDLE':'RUN'):rope?'SWING':route.diving?'DIVE':route.wings>.25?'GLIDE':'AIR'):'';
     $('readout').innerHTML='<b>'+Math.round(Math.hypot(p.v,p.vy)*3.6)+'</b> KM/H <small>'+stateLabel+' &nbsp; '+floor(p.z)+' M'+(chain?' &nbsp; ×'+chain:'')+'</small>';
     $('tip').hidden=tipTimer<=0;
     if(!watching&&p.z>best+50){best=floor(p.z);try{localStorage.setItem('kestrelBest',best)}catch{}}
   }
 }else time+=dt;
 if(watching&&elapsed>=30)home();
 adaptiveTick(real);
 displayFrame(dt,false,()=>{
   paint(cam,time,windMode&&!prefs.reducedFX?.29*clamp((relativeSpeed()-32)/42):0,dt*slow);
   overlay()
 })
 }finally{meter.cpu=meter.cpu*.92+(performance.now()-begin)*.08}
}
