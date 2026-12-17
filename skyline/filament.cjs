// Observe the vertex stream at the filament builder in a local test page.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const host=await require('./host.cjs')(),b=await chromium.launch({channel:'chrome'});
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}});
 await page.addInitScript(()=>{
   const frame=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:frame(f);
   window.segments=[];
 });
 await page.route('**/play*.js',async r=>{
   const response=await r.fetch();
   const content=await response.text();
   await r.fulfill({response,body:content.replace('loft(last,b,basis,','window.segments.push({last,b,travel,age,zip:!!zip});loft(last,b,basis,')})
 });
 await page.goto(host.url);await page.waitForFunction(()=>$('loadState').hidden);
 const stats=await page.evaluate(async()=>{
  const stats={frames:0,zip:0,swing:0,off:0,travel:0,complete:0,dup:0,discontinuity:0,stale:0,detached:0,errors:0};
  setPreset(1);await heroes.ensure(1);
  for(let i of [0,1]){
   home();selectHero(i);start();held={KeyE:true};let asked=false;
   for(let j=0;j<445;j++){
    if(j===278)held={};
    if(j>288&&!asked&&findZip(route)){askZip();asked=true}
    segments.length=0;simulate(1/60,false);
    displayFrame(1/60,false,()=>{
     pilot.draw(cam,1/60);
     const active=route.zip||rope;
     if(!active)stats.off++;
     if(!active&&segments.length)stats.stale++;
     if(segments.length){
       const a=segments[0];stats[a.zip?'zip':'swing']++;
       stats[a.travel<1?'travel':'complete']++;
       if(segments.length!==17)stats.dup++;
       if(!heroes.tips.some(v=>Math.hypot(v.x-a.last[0],v.y-1-a.last[1],v.z-a.last[2])<1e-5))stats.detached++;
       for(let j=1;j<segments.length;j++)if(segments[j].last!==segments[j-1].b)stats.discontinuity++;
     }
     stats.frames++
    })
    if(gl.getError())stats.errors++
   }
  }
  return stats
 });
 console.log(stats);fs.writeFileSync('skyline/checks/filament.json',JSON.stringify(stats,null,2));
 assert(stats.swing>100&&stats.zip>0&&stats.off>100&&stats.travel>8&&stats.complete>100);
 assert.equal(stats.dup+stats.discontinuity+stats.stale+stats.detached+stats.errors,0);
 }finally{await b.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
