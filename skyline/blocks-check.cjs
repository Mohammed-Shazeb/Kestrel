const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1200,height:680}});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,480))});p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,550))});
 await p.addInitScript(()=>{const frame=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='loop'?0:frame(fn)});
 await p.goto(require('url').pathToFileURL(require('path').resolve('Kestrel-Skyline.html')).href);
 await p.waitForFunction(()=>$('loadState').hidden,null,{timeout:18000});
 const checks=await p.evaluate(()=>{
  setPreset(2);chooseLight(0);camera(1);start();assist=true;
  const traces=[];
  for(const mode of ['normal','early','late','space','both','tap','street','rise']){
   home();start();assist=true;held={KeyE:true};
   if(mode==='street'||mode==='rise'){
    doDrop(0,33);route.theta=0;p.y=1;ground=true;p.clearance=0;
    held={KeyE:true,KeyW:true,Space:mode==='rise'};
   }
   let attached=false,release=-1,peak=0,from=0,fastest=0,span=0,age,initial,contact;
   for(let i=0;i<640;i++){
    if(rope){
     if(mode==='space'||mode==='both')held.Space=rope.age>.44;
     if((mode==='early'&&rope.age>.71)||((mode==='both'||mode==='late')&&rope.age>.92))held.KeyE=false;
     attached=true;age=rope.age;initial=p.vy;contact=rope.peak;
    }
    simulate(1/60,false);
    if(!rope&&attached&&release===-1){release=i;from=p.y;held={};}
    if(release>=0){
     if(mode==='tap'&&i===release+3)roamJump();
     if(p.y>peak){peak=p.y;span=i-release}
     fastest=Math.max(fastest,p.vy);
     if((p.vy<0&&i-release>21)||i-release>165)break;
    }
   }
   traces.push([mode,...[age,initial,contact,from,peak,peak-from,fastest,span/60].map(v=>Number(v?.toFixed(2)))]);
  }
  return traces
 });
 console.log('case, grip seconds, initial up, tension, release altitude, apex, gain, peak vy, airtime to apex');
 for(const t of checks)console.log(t.join(' '));
 const byName=Object.fromEntries(checks.map(r=>[r[0],r]));
 assert(checks.every(r=>r.slice(1).every(Number.isFinite)),'Invalid web trace');
 assert(byName.rise[5]>byName.street[5]+18,'Reeling from the street should climb above a plain web');
 assert(byName.space[6]>byName.normal[6]+8,'High launch should add height');
 assert(byName.tap[5]>byName.normal[5],'Tapping jump on release must not slow the climb');
 assert(byName.late[6]>byName.early[6],'Timing should matter');
 if(!process.argv.includes('--motion')){
  for(const [name,x,z,y,angle,tilt,light] of [
   ['avenue',-4,57,3,.05,.042,0],['shops',9,226,2,.38,.02,0],['side',76,31,3.5,.08,.08,0],
   ['outer',280,-745,4.1,.10,.12,2],['night',-2,271,3,.1,.04,1],['high',3,195,41,.12,.68,0],
   ['square',-4,82,8.4,.04,.125,2],['corner',8,280,2.3,.4,.06,1]
  ]){
   const result=await p.evaluate(([x,z,y,angle,tilt,light])=>{
    chooseLight(light);doDrop(x,z);route.theta=angle;p.y=y;skylineTour=true;
    for(let i=0;i<5;i++){
     Object.assign(cam,{x:0,y,z:p.z,yaw:0,pitch:tilt,roll:0,f:.86});paint(cam,4.7,0,1/60)
    }
    const out=document.createElement('canvas');out.width=900;out.height=510;
    out.getContext('2d').drawImage(canvas,0,0,out.width,out.height);
    return [gl.getError(),out.toDataURL('image/jpeg',.94).split(',')[1]]
   },[x,z,y,angle,tilt,light]);
   assert.equal(result[0],0);fs.writeFileSync('skyline/checks/block-'+name+'.jpg',Buffer.from(result[1],'base64'));
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,670));process.exitCode=1})
