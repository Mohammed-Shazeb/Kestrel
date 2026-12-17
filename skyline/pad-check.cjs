const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:812}});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,350))});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    window.testPad={buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0],id:'Xbox',index:1,connected:true,mapping:'standard'};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,window.testPad.connected?window.testPad:null]});
  });
  await page.goto(process.argv[2]||pathToFileURL(path.resolve('Kestrel-Skyline.html')).href);
  await page.waitForFunction(()=>document.getElementById('loadState')?.hidden,null,{timeout:30000});
  if(await page.locator('#statsNo').isVisible())await page.click('#statsNo');
  const trace=await page.evaluate(()=>{
   const pad=window.testPad,ok=(condition,name)=>{if(!condition)throw Error(name+' '+[state,arc?.phase,document.activeElement.id]);log.push(name)},log=[];
   let now=performance.now();
   function frame(buttons=[],axes=[0,0,0,0],n=1,advance=false){
     pad.axes=axes;pad.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=+b.pressed});
     for(let i=0;i<n;i++){
       now+=1000/60;padControl.poll(1/60,now);
       if(advance&&state==='playing'&&!mapOpen)simulate(1/60,!!arc)
     }
   }
   function tap(i){frame([i]);frame()}
   frame([], [.13,-.11,.03,0]);ok(!padControl.steer&&!document.body.classList.contains('usingPad'),'stick drift ignored');
   tap(3);ok(optionsOpen,'settings');tap(1);ok(!optionsOpen,'back');
   tap(0);ok(state==='playing'&&!!route,'launch from menu');
   assist=true;frame([7],undefined,194,true);ok(!!rope,'right trigger swing');
   frame([0,7],undefined,46,true);frame([],undefined,12,true);
   ok(!rope&&p.vy>26,'high release');
   frame([], [.65,-1,.84,-.81],13,true);ok(route.theta>.02&&route.orbitInput>.1&&route.pitchInput<-.1,'steering and free look');
   tap(4);ok(route.orbitInput===0&&route.pitchInput===0,'recenter');
   tap(8);ok(mapOpen,'map');tap(13);ok(Number.isInteger(pin?.place),'landmark selection');tap(5);ok(nyAtlas.zoom>1,'zoom');
   tap(0);ok(!mapOpen,'drop');
   frame([9],undefined,20);ok(state==='paused','pause edge');frame();tap(9);ok(state==='playing','resume');
   held.KeyW=true;frame([7],undefined,3,true);ok(held.KeyW&&!held.KeyE,'independent keyboard state');
   pad.connected=false;frame();ok(state==='paused'&&!padControl.keys&&!padControl.steer,'disconnect pauses');
   pad.id='DualSense Wireless Controller';pad.connected=true;tap(9);
   ok(state==='playing'&&$('padHelp').textContent.includes('R2'),'reconnect and PS prompts');
   doDrop(95,828);route.theta=0;frame([],undefined,188,true);
   const z=route.z;frame([5],[0,-1,0,0],60,true);ok(route.water&&route.z>z+3,'swim');
   frame([0],undefined,15,true);ok(!route.water&&p.y>2,'exit water');
   frame();home();frame();tap(15);ok(document.activeElement.id==='storyStart','D-pad mode selection');
   tap(0);ok(arc&&arc.phase==='talk','story');
   tap(1);ok(arc.phase!=='talk','skip dialogue');
   frame([2],undefined,3,true);ok(padControl.keys.KeyJ,'combat input');frame();
   tap(9);ok(arc.paused,'story pause');tap(9);ok(!arc.paused,'story resume');
   leaveArc();frame();
   return log;
  });
  console.log('Controller PASS',trace.join(', '));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1});
