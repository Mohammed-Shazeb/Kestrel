// Browser regression checks against the actual offline build. No HP, objective,
// checkpoint, distance, enemy or timer values are set by the test.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const build=path.resolve(__dirname,'../Kestrel-Skyline.html');
const output=path.resolve(__dirname,'story.json');
async function test(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const data={browser:browser.version(),errors:[],parts:[]};
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>{data.errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){data.errors.push(m.text());console.error(m.text().slice(0,220))}});
  await page.addInitScript(()=>{
   // Drive a deterministic 60 frames/sec with sampled renders and timed captions.
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
   let key=94513;
   Math.random=()=>((key=Math.imul(key,1664525)+1013904223)>>>0)/4294967296;
  });
  const url=pathToFileURL(build).href;
  const load=async()=>{
   await page.goto(url);
   await page.waitForFunction(()=>document.getElementById('loadState')?.hidden||!document.getElementById('reloadGame')?.hidden,null,{polling:40,timeout:18000});
   if(!await page.evaluate(()=>$('loadState').hidden))throw Error(await page.evaluate(()=>$('loadText').textContent));
   assert.equal(data.errors.length,0);
  };
  const checkHeap=await page.context().newCDPSession(page);
  const measure=async()=>{
   await checkHeap.send('HeapProfiler.collectGarbage');
   const {usedSize}=await checkHeap.send('Runtime.getHeapUsage');return usedSize;
  };
  const run=async(part)=>{
   const value=await page.evaluate(play,part);
   data.parts.push(value);
   console.log(part,value.simulatedSeconds+'s',value.stages.map(s=>s.id).join(' '),JSON.stringify(value.record),JSON.stringify(value.times));
   assert.equal(data.errors.length,0);
   return value
  };
  await load();
  await run('before-checkpoint');
  await load();
  await run('after-checkpoint');
  await load();
  await run('chapters');
  data.heapBefore=await measure();
  await run('first-challenges');
  await run('second-ending');
  await run('second-challenges');
  data.heapAfter=await measure();
  await load();
  const restored=await page.evaluate(()=>({record,times,runner,title:$('sTitle').textContent,badge:$('badge').textContent}));
  assert.equal(restored.record.done,3);assert.equal(restored.runner,1);
  assert.deepEqual(restored.times,data.parts.at(-1).times);assert.match(restored.badge,/4 \/ 4/);
  data.restored=restored;
  data.result='passed';
 }catch(e){
   data.result='failed';data.errors.push(e.stack);throw e
 }finally{
  await browser.close();
  fs.writeFileSync(output,JSON.stringify(data,null,2)+'\n');
 }
}
function play(part){
 const result={part,stages:[],failures:[],renders:0,rolls:0,counters:0,pulses:0,leaps:0},dt=1/60;
 let frames=0;
 const ensure=(ok,msg)=>{
  if(!ok)throw Error(part+' '+msg+' '+JSON.stringify({frames,state,record,time:call?.t,i:call?.i,n:call?.n,links:call?.links,dist:call?.dist,p:[p.x,p.y,p.z,p.v],chapter:arc?.ch,wave:arc?.wave,phase:arc?.phase,hero:arc&&[arc.hero.x,arc.hero.z,arc.hero.hp],enemies:arc?.enemies.map(e=>[e.x,e.z,e.hp]),car:arc?.car,locks:arc?.locks}))
 };
 const finish=()=>Object.assign(result,{runner,simulatedSeconds:Math.round(frames/60),record:{...record},times:[...times]});
 const frame=()=>{
   simulate(dt,!!arc);frames++;
   ensure([p.x,p.y,p.z,p.v,...(arc?[arc.hero.x,arc.hero.z,arc.hero.hp,...arc.enemies.flatMap(e=>[e.hp,e.x,e.z])]:[])].every(Number.isFinite),'nonfinite state');
 };
 const sample=()=>{
   displayFrame(dt,!!arc,()=>{paint(cam,time,0,dt);if(arc){arcFX();arcUI()}else overlay()});
   ensure([cam.x,cam.y,cam.z,cam.pitch,cam.yaw].every(Number.isFinite),'nonfinite camera');
   ensure(gl.getError()===gl.NO_ERROR,'WebGL sample failed');
   result.renders++
 };
 const press=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const key=code=>{press(code,true);press(code,false)};
 const click=(sel)=>{const el=document.querySelector(sel);ensure(el&&!el.disabled&&!el.closest('[hidden]'),'inactive button '+sel);el.click()};
 const checkpoint=()=>JSON.parse(localStorage.getItem(sigKey));
 const verifyCheckpoint=()=>ensure(JSON.stringify(checkpoint())===JSON.stringify(record),'record mismatch');
 if(part==='chapters'){
   ensure(record.done===1&&record.open===4,'end unlock');
   const saved=JSON.stringify(record);
   for(let i=0;i<5;i++){
     click('#reels');click('[data-action=part'+i+']');ensure(arc.replay&&arc.ch===i,'chapter select');
     key('KeyX');frame();sample();
     const m=arc.hero,e=arc.enemies[0];
     if(i===0){
       const x=m.x,z=m.z,hp=e.hp;
       key('KeyV');frame();sample();
       ensure(runner===1&&m.x===x&&m.z===z&&$('heroTag').textContent==='Prism','swap actor in combat');
       key('KeyV');ensure(runner===0,'restore actor');
       press('KeyJ',true);
       for(let n=0;n<12;n++)frame();
       ensure(m.contact&&e.hp===hp&&gap(m,e)>1.26,'a distant jab caused damage');
       result.missedAt=gap(m,e);
       for(let n=0;n<60&&e.hp===hp;n++)frame();
       press('KeyJ',false);
       ensure(e.hp<hp&&gap(m,e)<=1.28,'in-range strike failed');
       result.hitAt=gap(m,e);
       const face={x:0,z:0,face:0};
       ensure(!arcReach(face,{x:0,z:-1},1.26,.18)&&!arcReach(face,{x:0,z:1,lift:2},1.26,.18),'rear or high target accepted');
       key('KeyO');ensure(arc.paused&&!$('optionsSheet').hidden,'combat settings');
       click('#optClose');ensure(!arc.paused&&$('optionsSheet').hidden,'combat settings resume');
     }
     if(i===4){
       press('KeyJ',true);
       for(let n=0;n<600&&!(arc.fuel>=60&&m.stun<=0&&gap(m,e)<3.7);n++)frame();
       press('KeyJ',false);
       const hp=e.hp;key('KeyL');
       ensure(m.act==='pulse'&&e.hp===hp,'pulse charge');
       for(let n=0;n<40&&m.age<.19;n++)frame();
       ensure(e.hp===hp,'premature pulse damage');
       for(let n=0;n<40&&m.age<.26;n++)frame();
       ensure(hp-e.hp===39&&m.pulseHit,'pulse damage timing');sample();
       result.pulseDamage=hp-e.hp;result.pulses++
     }
     key('Escape');ensure(arc.paused,'pause replay');click('[data-action=home]');
     ensure(state==='ready'&&!arc&&JSON.stringify(record)===saved,'chapter replay changed save');verifyCheckpoint();
     result.stages.push({id:'part'+i});
   }
   return finish()
 }
 if(part.endsWith('challenges')){
   ensure(runner===(part==='first-challenges'?0:1),'wrong challenge actor');
   click('#campaign');
   for(let i=0;i<4;i++){
     click('#job'+i);click('#begin');
     ensure(state==='playing'&&call.i===i,'start');
     if(runner===0){
       for(let n=0;n<2700&&state==='playing';n++)frame();
       ensure(state==='result'&&!success&&!times[i],'expected loss');
       result.failures.push({id:jobs[i].name,t:call.t,reason:$('message').textContent});click('#continue');
       ensure(state==='playing'&&call.i===i&&call.t===0,'retry');
     }
     key('Escape');frame();ensure(state==='paused'&&call.t===0,'pause');click('#play');
     press('KeyE',true);press('ShiftLeft',true);
     for(let n=0;n<2700&&state==='playing';n++){
       held.KeyX=i===2||i===1&&call.inRange;
       held.KeyW=i===2&&p.y>37;
       if(i===3){
         const aim=call.x-p.x-.19*p.vx;
         held.KeyA=aim<-.35;held.KeyD=aim>.35;
       }
       frame();
       if((n===25||n===365)&&state==='playing')sample();
     }
     ensure(state==='result'&&success&&times[i]>0,'challenge incomplete');
     result.stages.push({id:jobs[i].name,seconds:call.t,count:call.n,swings:call.links});
     ensure(JSON.stringify(JSON.parse(localStorage.getItem('KestrelBlackout1')))===JSON.stringify(times),'PB write');
     click('#continue');ensure(menu==='board','return to board')
   }
   click('#back');ensure(state==='ready','exit board');
   return finish()
 }
 const full=part==='second-ending';
 if(full){click('#iris');ensure(runner===1&&record.done===1,'second hero')}
 if(part==='after-checkpoint')ensure(record.ch===0&&record.wave===1&&record.falls===1,'reload checkpoint');
 click('#storyStart');
 ensure(arc&&arc.ch===0&&arc.wave===(part==='after-checkpoint'?1:0),'start');
 let lastID='',lastPhase='',stage=null;
 while(frames<60*1000){
   const a=arc,phase=a.phase;
   if(phase!==lastPhase){
     sample();lastPhase=phase;
   }
   if(phase==='talk'){
     if(!full)key('KeyX');else frame();
     continue
   }
   if(phase==='ending'){
     ensure(record.done===(full?3:1)&&record.open===4,'epilogue flags');
     verifyCheckpoint();
     result.ending=document.querySelector('#sequence h2').textContent;
     click('#sequence [data-action=home]');ensure(!arc&&state==='ready','exit story');
     return finish()
   }
   if(phase==='choice'){click('#sequence [data-action='+(full?'cut':'save')+']');continue}
   if(phase==='dead')ensure(false,'unexpected loss');
   if(phase==='fight'||phase==='chase'){
     const id=(a.ch+1)+'.'+(a.wave+1);
     if(lastID!==id){
       lastID=id;
       verifyCheckpoint();ensure(record.ch===a.ch&&record.wave===a.wave,'checkpoint missing');
       if(id==='1.2'&&part==='before-checkpoint'){
         key('Escape');click('#sequence [data-action=home]');return finish()
       }
       if(!full){
         const falls=record.falls,clock=a.clock;
         key('Escape');frame();ensure(a.paused&&a.clock===clock,'pause failed');key('Escape');
         for(let n=0;n<60*100&&arc.phase!=='dead';n++)frame();
         ensure(arc.phase==='dead'&&record.falls===falls+1,'failed to lose encounter '+id);
         verifyCheckpoint();result.failures.push({id,seconds:a.clock});
         click('#sequence [data-action=retry]');
         ensure(arc.phase===phase&&arc.ch===a.ch&&arc.wave===a.wave&&arc.hero.hp===100,'retry '+id);
       }
       result.stages.push(stage={id,phase,seconds:0,start:frames});
       continue
     }
     if(phase==='chase'){
       held.KeyE=true;held.ShiftLeft=true;
       held.KeyD=a.lineX!=null&&a.lineX<=0;held.KeyA=a.lineX!=null&&a.lineX>0;
       if(a.car-p.z<=33&&a.latch<=0)key('KeyJ');
       stage.locks=a.locks
     }else{
       const hero=a.hero,near=nearest(hero),age=(frames-stage.start)*dt;
       if(age===0&&full){key('Space');if(hero.jump)result.leaps++}
       const warning=a.enemies.some(m=>m.hp>0&&m.act==='wind'&&m.dur-m.age<.14)||a.over>0&&a.over<.13;
       if(warning&&hero.cd<=0&&hero.stun<=0&&hero.act!=='pulse'){
         key('KeyK');if(hero.act==='roll')result.rolls++
       }else if(a.fuel>=60&&hero.stun<=0&&['jab','idle'].includes(hero.act)&&near&&gap(hero,near)<3.5){
         key('KeyL');if(hero.act==='pulse')result.pulses++
       }
       held.KeyJ=true;
       if(hero.riposte&&hero.act==='jab'&&hero.age<dt&&!stage.riposte)result.counters++;
       stage.riposte=!!hero.riposte&&hero.act==='jab';
     }
     stage.seconds=(frames-stage.start)*dt;
     if(frames-stage.start===45)sample();
     ensure(stage.seconds<90,'encounter timeout')
   }
   frame()
 }
 throw Error('Campaign timeout '+part)
}
test().catch(e=>{console.error(e);process.exitCode=1});

