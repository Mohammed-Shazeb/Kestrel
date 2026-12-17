const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const page=await b.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>console.error(e.message.slice(0,220)));
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))});
await page.addInitScript(()=>{let raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)});
await page.goto(require('url').pathToFileURL(path.resolve('Kestrel-Skyline.html')).href);
await page.waitForFunction(()=>$('loadState').hidden);
const pics=await page.evaluate(async()=>{
 setPreset(2);await heroes.ensure(1);
 const shots={},fail=[];
 const check=(ok,msg)=>{if(!ok)fail.push(msg+' '+[route.x,route.z,p.y,p.vy,heroes.stats.clip])};
 function run(n,keys={},name){
 held=keys;
 for(let i=0;i<n;i++){
 simulate(1/60,false);displayFrame(1/60,false,()=>{
 if(name&&i===n-1){paint(cam,time,0,1/60);shots[name]=canvas.toDataURL('image/jpeg',.92).split(',')[1]}
 else heroes.draw(cam,1/60);
 });
 if(!Number.isFinite(cam.y+p.y+route.x+route.z)||gl.getError())throw Error('render state');
 }
 }
 for(const id of [0,1]){
 home();chooseLight(id?1:0);selectHero(id);camera(1);start();assist=true;
 run(122,{KeyE:true},'city'+id);
 run(124,{KeyE:true},'tower'+id);
 doDrop(95,828);route.theta=0;
 run(180,{},'tread'+id);check(route.water&&!ground&&heroes.stats.clip==='Swim','tread');
 run(138,{KeyW:true},'swim'+id);check(route.water&&p.v>3&&route.z>833,'stroke');
 run(66,{KeyW:true,KeyD:true,ShiftLeft:true},'turn'+id);check(route.water&&p.v>5&&route.theta>1,'turn');
 run(25,{Space:true});check(!route.water&&p.y>3,'launch');
 doDrop(35,864);route.theta=-PI/2;
 run(155,{});run(600,{ShiftLeft:true},'bridge'+id);
 check(route.water&&p.y<1.1&&route.x< -16,'underpass');
 doDrop(93,1073);route.theta=0;
 run(155,{});run(148,{KeyW:true});check(!route.water&&ground,'shore');
 doDrop(0,cityBounds.z-7);route.theta=0;
 run(155,{});run(180,{KeyW:true,ShiftLeft:true},'ocean'+id);
 check(route.water&&route.z>cityBounds.z+2&&p.y<1,'open sea');
 route.theta=PI;run(210,{KeyW:true,ShiftLeft:true});
 check(!route.water&&ground,'ocean landfall');
 doDrop(1590,120);route.theta=0;
 run(180,{});check(route.water,'hudson');
 run(30,{KeyE:true});check(!route.water&&p.y>1.2,'web exit');
 }
 return {shots,fail}
});
for(let [n,data] of Object.entries(pics.shots))fs.writeFileSync('skyline/checks/'+n+'.jpg',Buffer.from(data,'base64'));
console.log('Swim failures',pics.fail);if(pics.fail.length)process.exitCode=1;
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1});
