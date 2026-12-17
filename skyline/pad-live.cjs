const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const host=await require('./host.cjs')();
 let b;
 try{
  b=await chromium.launch({channel:'chrome'});
  const page=await b.newPage({viewport:{width:1360,height:812}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,190))});
  await page.addInitScript(()=>{
    window.pad={buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0],id:'Xbox',index:0,connected:true,mapping:'standard'};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad.connected?window.pad:null]});
  });
  await page.goto(host.url);
  const wait=condition=>page.waitForFunction(condition,null,{timeout:40000});
  await wait(()=>document.getElementById('loadState').hidden);
  await page.bringToFront();
  assert.equal(await page.evaluate(()=>state),'ready');
  await page.evaluate(()=>window.pad.axes[0]=.42);
  await wait(()=>document.body.classList.contains('usingPad')&&document.activeElement.id==='play');
  await page.evaluate(()=>window.pad.axes[0]=0);
  await page.screenshot({path:'skyline/checks/pad-menu.jpg',quality:89});
  await page.evaluate(()=>window.pad.buttons[0].pressed=true);
  await wait(()=>state==='playing');
  await page.evaluate(()=>{window.pad.buttons[0].pressed=false;window.pad.buttons[7].value=.82});
  await wait(()=>!!rope);
  await page.evaluate(()=>{window.pad.buttons[0].pressed=true});
  await wait(()=>!rope&&p.vy>27);
  console.log('Real-time FPS loop, analog trigger and launch',await page.evaluate(()=>[Math.round(p.y),Math.round(p.vy)]));
  await page.evaluate(()=>window.pad.connected=false);
  await wait(()=>state==='paused');
  await page.keyboard.press('Escape');
  await wait(()=>state==='playing');
  assert.deepEqual(errors,[]);console.log('Split build gamepad, disconnect, keyboard handoff PASS')
 }finally{await b?.close();host.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
