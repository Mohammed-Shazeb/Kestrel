const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 const tab=await b.newPage({viewport:{width:1360,height:800}});
 const errors=[];tab.on('pageerror',e=>errors.push(e.message));
 await tab.goto(require('url').pathToFileURL(path.resolve('Kestrel-Skyline.html')).href);
 await tab.waitForFunction(()=>$('loadState').hidden);
 await tab.evaluate(()=>{setPreset(0); chooseLight(1)});
 await tab.click('#play');await tab.keyboard.press('Tab');
 const map=tab.locator('#atlasCity');await map.waitFor({state:'visible'});
 const rect=await map.boundingBox();
 await tab.mouse.click(rect.x+rect.width*.5,rect.y+rect.height*.973);
 const label=await tab.innerText('#pinText');console.log(label);assert.match(label,/open water/i);
 await tab.click('#drop');
 await tab.waitForFunction(()=>route?.water&&heroes.stats.clip==='Swim');
 const start=await tab.evaluate(()=>[route.x,route.z]);
 await tab.keyboard.down('w');
 await tab.waitForFunction(([x,z])=>route.water&&Math.hypot(route.x-x,route.z-z)>3,start);
 await tab.keyboard.up('w');await tab.keyboard.press('Space');
 await tab.waitForFunction(()=>!route.water&&p.y>2);
 assert.deepEqual(errors,[]);console.log('Night map, ocean drop, swim and Space exit passed');
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1});
