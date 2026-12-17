const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage({viewport:{width:1536,height:938}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 await page.addInitScript(()=>{const f=requestAnimationFrame;window.requestAnimationFrame=cb=>cb.name==='loop'?0:f(cb)});
 await page.goto(require('url').pathToFileURL(require('path').resolve('Kestrel-Skyline.html')).href);
 await page.waitForFunction(()=>$('loadState').hidden,null,{timeout:14000});
 await page.evaluate(()=>{setPreset(2);chooseLight(0);camera(1);start();toggleChart(true)});
 await page.screenshot({path:'skyline/checks/full-chart.jpg'});
 console.log(await page.evaluate(()=>({plots:plots.length,bounds:cityBounds,places:cityPlaces.map(([x,z,n])=>[n,waterAt(x,z)]),points:nyAtlas.points.length,dry:sectors.flatMap(s=>s.cells).filter(c=>c.type!=='water').length})));
 const box=await page.locator('#atlasCity').boundingBox();
 const pointer=(u,v)=>page.mouse.move(box.x+box.width*u,box.y+box.height*v);
 for(let key of [9,1,4,5,6,14,15,16]){
   let spot=await page.evaluate(i=>nyAtlas.points.find(o=>o.i===i),key-1);
   assert(spot);await pointer(.5+spot.u/1000,.5+spot.v/1000);
   await page.mouse.down();await page.mouse.up();
   assert.equal(await page.evaluate(()=>pin.place),key-1);
 }
 await pointer(.44,.48);await page.mouse.wheel(0,-500);
 await page.waitForFunction(()=>nyAtlas.zoom>1);
 const x0=await page.evaluate(()=>nyAtlas.x);
 await page.mouse.down();await pointer(.62,.44);await page.mouse.up();
 assert(await page.evaluate(x=>nyAtlas.x>x&&pin.place===15,x0));
 await page.click('#fitNY');assert(await page.evaluate(()=>nyAtlas.zoom===1&&nyAtlas.x===0));
 await page.click('#places button:nth-child(14)');await page.click('#zoomInNY');await page.click('#zoomInNY');
 await page.screenshot({path:'skyline/checks/zoom-chart.jpg'});
 await page.click('#drop');
 assert(await page.evaluate(()=>route.x===libertyX&&route.z===libertyZ&&p.y>100));
 const shots=await page.evaluate(()=>{
 const out={};
 for(const [x,z] of [[1164,1820],[-620,2460],[353,-2540],[2400,2740],[-2320,-2700]]){
   doDrop(x,z);held={};
   for(let i=0;i<250;i++){simulate(1/60,false);displayFrame(1/60,false,()=>heroes.draw(cam,1/60))}
   if(!Number.isFinite(p.y)||route.water||p.y<.9||x===1164&&p.y<81)throw Error('landfall '+[x,z,p.y,route.water])
 }

 for(let [n,x,z,y,t,a,light] of [['liberty',1164,1690,56,0,.065,0],['sun-liberty',1240,1720,77,-.68,.22,2],['uptown',100,-2700,150,.06,.4,0],['broadway',389,-1120,71,0,.41,0],['south',-600,2670,83,Math.PI,.34,0],['harbor',1020,2120,147,Math.PI,.35,2]]){
 chooseLight(light);doDrop(x,z);route.theta=t;p.y=y;
 for(let i=0;i<10;i++){cam.x=0;cam.y=y+2;cam.z=p.z-6;cam.yaw=0;cam.pitch=a;cam.roll=0;cam.f=.89;paint(cam,time,0,1/60)}
 out[n]=canvas.toDataURL('image/jpeg',.91).split(',')[1];
 }
 return out});
 for(let [key,data] of Object.entries(shots))fs.writeFileSync('skyline/checks/'+key+'.jpg',Buffer.from(data,'base64'));
 assert.deepEqual(errors,[]);console.log('atlas pass');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,540));process.exitCode=1})
