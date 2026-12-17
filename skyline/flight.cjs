// Run from the project directory using node skyline/checks/flight.cjs.
// GPU smoke tests use Chrome. Fixed-step checks advance the production simulation
// explicitly without waiting for vsync.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const errors=[];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  });
  await page.goto(pathToFileURL(path.resolve('Kestrel-Skyline.html')).href);
  await page.waitForFunction(()=>document.getElementById('loadState')?.hidden||!document.getElementById('reloadGame')?.hidden,null,{timeout:25000,polling:100});
  if(!await page.locator('#loadState').isHidden())throw Error(await page.locator('#loadText').textContent());
  const report=await page.evaluate(()=>{
    const r={passed:[],failures:{},metrics:{}},m=r.metrics;
    const check=(condition,name,data={})=>{
      if(!condition)r.failures[name]??=data;else if(!r.passed.includes(name))r.passed.push(name)
    };
    const step=(n=1)=>{while(n-->0)simulate(tick,false)};
    const pos=()=>[route.x,p.y,route.z,route.dx,p.vy,route.dz,route.theta];
    const equal=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6);
    const spawn=(x=0,z=165,y=51,v=27)=>{
      streetStart();doDrop(x,z);p.y=y;p.clearance=y-1;p.v=route.dz=v;route.airTime=.5;time=0;
      held={};assist=true;prefs.autoGlide=true
    };
    const draw=()=>{
      displayFrame(1/60,false,()=>paint(cam,time,0,1/60));
      const id=['relay','prism'][runner]+(tier===0?'-low':'');
      const err=gl.getError();
      check(heroes.stats.id===id&&heroes.stats.draws>0&&!err,'GPU '+id,{id:heroes.stats.id,err})
    };
    // Start on a real city street using the same controls as a normal launch.
    streetStart();step(125);held.KeyW=true;step(155);
    check(ground&&p.v>5&&route.z>171,'street run',pos());
    jump();step(59);check(p.y>4&&!ground,'jump',pos());
    step(135);check(ground&&p.y===1&&!route.glide,'land without wing deployment',pos());
    held={KeyS:true};step(100);check(route.dz<0&&route.reverse,'reverse',pos());
    held={};step(100);check(p.v<.05,'stop',pos());
    held={KeyW:true,KeyD:true};step(38);check(route.dx>1&&route.dz>1,'diagonal movement',pos());
    held={};let frozen=pos();pause();simulate(.1,false);
    check(state==='paused'&&equal(frozen,pos()),'pause freezes controller',pos());
    pause();check(state==='playing','resume');
    // Shot selection checks include a real facade and deliberately invalid rays.
    spawn();let target=reachableAnchor(route);
    check(!!target,'nearby target',pos());
    if(target){
      let wall={x:target.ax/2,z:(165+target.az)/2,w:4,d:4,base:0,h:300,tag:'prop'};
      let fixture={...route,near:[wall,target.building]};
      let other=reachableAnchor(fixture);
      check(!other||other.ax!==target.ax||other.az!==target.az,'occluded ray rejected',other);
      latch();
      if(rope){
        route.near=[...route.near,wall];ropeStep(route,tick,false);
        check(!rope&&!route.autowing,'new obstruction detaches web')
      }
      spawn();latch();
      if(rope){route.near=route.near.filter(b=>b!==rope.building);ropeStep(route,tick,false);check(!rope,'missing anchor detaches web')}
    }
    spawn(0,165,324);check(!latch()&&!rope,'sky rejection');
    // Verify preserved tangent without the optional timed assist.
    const release=(n)=>{
      spawn();assist=false;held.KeyE=true;step(n);
      let a=pos(),attached=!!rope;unhook();
      check(attached&&equal(a,pos()),'preserve velocity at tick '+n,{attached,a,b:pos()});return pos()
    };
    m.early=release(30);m.late=release(155);
    check(Math.abs(m.early[4]-m.late[4])>.5,'release timing changes trajectory',{...m});
    spawn();held.KeyE=true;step(25);
    let attached=rope,location=pos();
    for(const detail of [1,0]){setPreset(detail);
     for(let i of [1,0]){
      selectHero(i);draw();
      check(!!rope&&rope===attached&&equal(location,pos())&&Number.isFinite(heroes.stats.hand?.x),'switch preserves anchor and momentum',pos())
     }
    }
    // Capture all wing state transitions using actual movement inputs.
    held={};step(34);check(!route.glide&&route.wings===0,'wing delay');
    step(12);check(route.wingState==='deploying','deploy',route.wingState);
    step(44);draw();check(route.glide&&route.wingState==='deployed','automatic glide',route.wingState);
    const energy=()=>Math.hypot(route.dx,p.vy,route.dz)**2*.5+p.y*flightLimits.gravity;
    let before=energy();held={Space:true};step(36);
    check(energy()<before&&p.vy>0,'pull up trades kinetic energy for height',{before,after:energy(),vy:p.vy});
    held={KeyQ:true};step(3);
    check(!route.glide&&route.wingState==='folding'&&route.diving,'dive folds wings');
    step(60);check(!route.wings&&p.vy<0,'dive accelerates down',pos());
    held={KeyG:true};step(52);check(route.wings===1,'manual glide after dive',pos());
    held={KeyE:true};step(3);check(!rope&&route.wings>0,'wait for fold before web');
    step(63);check(!!rope&&!route.wings,'reattach from glide',pos());
    spawn();prefs.autoGlide=false;held.KeyE=true;step(34);held={};step(90);check(!route.wings,'auto glide off');
    held.KeyG=true;step(47);check(route.glide,'manual override');
    route.dx=0;route.dz=5;step(18);check(!route.glide&&!route.wings,'stall exits glide');
    spawn(0,165,4);held.KeyG=true;step(24);check(route.wings===0,'low altitude inhibition');
    // Compare matching input timelines under different presentation schedules.
    function replay(hz){
      home();time=0;start();held={KeyE:true};
      for(let s=0;s<12;s++){
        held.KeyD=s===4;held.KeyA=s===6;held.ShiftLeft=s===8;
        for(let n=0;n<hz;n++){
          simulate(1/hz,false);let truth=pos();
          displayFrame(1/hz,false,()=>{});
          if(!equal(truth,pos()))check(false,'render restores simulation transform',{hz,s,n})
        }
      }
      return pos()
    }
    m.replays={};for(let hz of [120,60,24,15,10])m.replays[hz]=replay(hz);
    check(Object.values(m.replays).every(v=>equal(v,m.replays[120])),'fixed-step parity 10–120 Hz',m.replays);
    const t=time;simulate(1,false);check(time-t<=.100001,'bounded catch-up',time-t);
    // A thin test wall isolates swept collision and camera obstruction.
    spawn(0,165,10,66);
    const testWall={x:0,z:165.68,w:3,d:.025,base:0,h:22,tag:'building'};
    route.close=[testWall];slideFlight(route,tick,false);
    check(route.z<=165.186&&route.dz===0,'swept wall contact',pos());
    route.orbitInput=PI;camera(1);let eye=positioned(cam);
    check(eye.z<testWall.z-testWall.d,'camera reversal at wall',eye);
    recenterFlight();camera(1);check(abs(cam.yaw)<.002&&cam.z<p.z,'camera recenter',cam);
    // Land on a moving deck, stay aboard, then jump off.
    spawn(438,691,11,0);p.vy=-10;step(85);
    let at=route.x;step(120);
    check(route.carried&&ground&&Math.abs(route.x-at+6)<.04,'ride moving ferry',{at,after:pos(),carried:route.carried});
    jump();step(8);check(!route.carried&&!ground&&p.vy>0,'leave ferry',pos());
    // Use a vehicle waiting at a red light, injecting the approach velocity
    // immediately outside the body's collision surface on the same avenue.
    let parked=[];
    sideCars(0,165,10,96,(x,z,axis,sign,type,v,h,key)=>{
      // Find a stopped vehicle between the double yellow and the first
      // white divider. The lane centre can shift as the road is repainted.
      if(!axis&&v===0&&h===0&&abs(x)>1.3&&abs(x)<3.15&&abs(z-165)<76)
        parked.push({x,z,sign,type,key})
    });
    check(parked.length>0,'standing traffic fixture');
    if(parked.length){
      const {x,z,sign,type}=parked[0],width=carShape[type][0];
      m.car={};
      for(const [name,speed] of [['brush',3],['impact',16]]){
        spawn(x-sign*(width+.32),z,1.4,0);time=10;
        route.dx=sign*speed;step();
        m.car[name]={reaction:p.vehicleHit,vy:p.vy,shock:p.shock};
        check(p.vehicleHit===name&&((p.vy>0)===(name==='impact')),'car '+name,m.car[name])
      }
      spawn(x,z,5,0);time=10;p.vy=-10;step(34);
      m.car.roof={reaction:p.vehicleHit,carried:route.carried,y:p.y};
      check(p.vehicleHit==='roof'&&route.carried&&ground,'car roof landing',m.car.roof)
    }
    m.bridge=[];
    for(const x of [-212,0,212]){
      spawn(x,862,2,0);p.vy=40;let peak=0;
      for(let k=0;k<90;k++){step();peak=Math.max(peak,p.y)}
      check(peak<(x?11:12),'bridge underside '+x,{peak});
      spawn(x,862,20,0);step(136);
      check(ground&&abs(p.y-(x?12:13))<.01,'bridge deck '+x,pos());
      const edge=x+(x?8:12.65);
      spawn(edge+.65,630,1,0);route.dx=-7;route.theta=-PI*.5;held.KeyW=true;let rise=0;
      for(let n=0;n<50;n++){
        const before=p.y;step();rise=Math.max(rise,p.y-before)
      }
      m.bridge.push({x,peak,rise,after:pos()});
      check(rise<1,'no vertical snap at bridge ramp '+x,{rise,after:pos()});
      spawn(x,649,1,-8);route.theta=PI;held.KeyW=true;
      let underRise=0;
      for(let n=0;n<45;n++){
        const before=p.y;step();underRise=Math.max(underRise,p.y-before)
      }
      m.bridge.at(-1).underRise=underRise;
      check(underRise<1,'no snap from water to upper deck '+x,{underRise,after:pos()});
      for(const side of [1,-1]){
        const startZ=side===1?575:1153;
        spawn(x,startZ,1,0);ground=true;route.theta=side===1?0:PI;
        held={KeyW:true,ShiftLeft:true};step(1100);
        const summit=pos(),climbed=ground&&side*(route.z-startZ)>75&&abs(p.y-(x?12:13))<.01;
        route.theta+=PI;step(1200);
        const returned=ground&&side*(route.z-startZ)<0&&abs(p.y-1)<.01;
        check(climbed&&returned,'climb and descend incline '+x+' from '+startZ,{summit,back:pos()})
      }
    }
    // A scripted run across multiple parts of the live city. No artificial
    // collision objects are in scope here. Exercise both assisted and manual play.
    const stats=m.stress={ticks:0,meters:0,shots:0,wallTicks:0,glideTicks:0,peakStretch:0,obstructed:0,peakSpeed:0,overlapTicks:0,viewOverlapTicks:0,peakStep:0};
    const inner=(x,y,z,b,radius,height)=>abs(x-b.x)<b.w+radius-.002&&abs(z-b.z)<b.d+radius-.002&&y>b.base-height+.002&&y<b.h+height-.002;
    const actorOverlap=b=>inner(route.x,p.y,route.z,b,flightLimits.radius,flightLimits.halfHeight);
    for(const [x,z] of [[0,165],[0,0],[-212,570],[212,1220],[1028,250],[-1004,-700],[-34,-841],[1274,1266],[-888,1333],[338,-1322]]){
      streetStart();doDrop(x,z);time=0;
      let previous=null,snapshot,old=pos();assist=x%3===0;
      for(let k=0;k<7200;k++){
        const cycle=k%370;
        held.KeyW=true;held.KeyE=cycle<262;held.KeyG=cycle>=290;
        held.KeyD=k%991>855;held.KeyA=k%1575>1450;
        held.KeyQ=k%1561>1460;held.ShiftLeft=k%511<114;
        held.Space=k%622===3;
        if(k%1153===52)selectHero(1-runner);
        step();stats.ticks++;
        let current=pos();
        if(!current.every(Number.isFinite)){check(false,'finite state',{k,x,z,current});break}
        let stepSize=Math.hypot(...current.slice(0,3).map((v,i)=>v-old[i]));
        if(stepSize>stats.peakStep){
          stats.peakStep=stepSize;
          if(stepSize>1.5)stats.jump={k,x,z,old,current,carried:route.carried,ground}
        }
        stats.peakSpeed=Math.max(stats.peakSpeed,Math.hypot(route.dx,route.dz));
        old=current;
        if(route.wall>.5)stats.wallTicks++;
        if(route.wings>.75)stats.glideTicks++;
        if(route.close.some(actorOverlap)){
          stats.overlapTicks++;
          stats.firstOverlap??={x,z,k,current,box:route.close.find(actorOverlap)}
        }
        if(k%4===0){
          camera(1/30);let v=positioned(cam);
          const cameraOverlap=b=>inner(v.x,v.y,v.z,b,.08,.08);
          if(route.close.some(cameraOverlap)){
            stats.viewOverlapTicks++;
            stats.firstBlockedView??={x,z,k,current,v,box:route.close.find(cameraOverlap)}
          }
        }
        if(rope){
          const {ax,az,y,len,building:b}=rope,dx=ax-route.x,dy=y-p.y,dz=az-route.z;
          if(previous!==rope){
            stats.shots++;snapshot=[ax,y,az];
            const qx=abs(ax-b.x)-b.w,qz=abs(az-b.z)-b.d;
            if(abs(Math.max(qx,qz))>.0001||y<b.base||y>b.h||b.tag==='prop'||len>flightLimits.reach+.001)
              check(false,'anchor coordinates on reachable solid',{k,x,z,rope})
          }
          let stretch=Math.hypot(dx,dy,dz)-len;
          if(stretch>stats.peakStretch){stats.peakStretch=stretch;if(stretch>.01)stats.stretchExample={k,x,z,current,rope:{...rope}}}
          if(!equal(snapshot,[ax,y,az]))check(false,'stable anchor',{snapshot,rope});
          if(route.wings>0)check(false,'no wings while attached',{x,z,k,w:route.wings});
          if(flightRay(route.near,route.x,p.y+.42,route.z,dx,dy-.42,dz,0,0,b)<.9998)stats.obstructed++
        }
        previous=rope
      }
      stats.meters+=route.distance
    }
    check(stats.shots>40&&stats.wallTicks>0&&stats.glideTicks>0,'sustained traversal coverage');
    check(stats.peakSpeed<=flightLimits.speed+.01&&stats.peakStep<1.5,'no unbounded speed or teleport');
    check(stats.peakStretch<.05,'web constraint');
    check(!stats.overlapTicks,'no player penetration');
    check(!stats.viewOverlapTicks,'no camera penetration');
    check(!stats.obstructed,'line of sight at end of tick');
    return r
  });
  // Force a collection between matched rendered passes to distinguish cache
  // warmup from retained JS objects. This excludes native GPU and driver memory.
  const cdp=await page.context().newCDPSession(page);
  const rendered=report.metrics.rendered={passes:[],frames:0,simulatedHz:30};
  for(let pass=0;pass<4;pass++){
    const data=await page.evaluate(()=>{
      time=0;streetStart();
      const poses=new Set();let frames=0;
      for(let i=0;i<330;i++){
        held.KeyE=i%96<72;held.KeyG=!held.KeyE;held.ShiftLeft=i%134===0;
        if(i===0||i===165)selectHero(i?0:1);
        simulate(1/30,false);
        displayFrame(1/30,false,()=>{paint(cam,time,0,1/30);overlay()});
        poses.add(heroes.stats.clip);frames++;
      }
      gl.finish();
      return {frames,poses:[...poses],err:gl.getError(),meters:route.distance}
    });
    if(data.err)errors.push('WebGL error '+data.err);
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize}=await cdp.send('Runtime.getHeapUsage');
    rendered.passes.push({...data,postGCBytes:usedSize});rendered.frames+=data.frames
  }
  rendered.postGCChange=rendered.passes.at(-1).postGCBytes-rendered.passes[0].postGCBytes;
  console.log('Rendered',rendered.frames,'post-GC change',rendered.postGCChange);
  report.errors=errors;report.chrome=browser.version();
  fs.writeFileSync('skyline/checks/flight.json',JSON.stringify(report,null,2));
  console.log('Passed',report.passed.length,'Failures',report.failures,'Metrics',report.metrics.stress,'Errors',errors);
  if(errors.length||Object.keys(report.failures).length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1})
