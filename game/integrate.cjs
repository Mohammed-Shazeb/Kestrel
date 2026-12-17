module.exports=(replace,after,read,at)=>{
 const line=(i,a,b)=>{if(!at(i).includes(a))throw Error('Missing '+a+' at '+i); replace(i,i,at(i).replace(a,b))};
 require('./combat.cjs')(replace,after,at);
 line(214,'</style>',read('style.css')+'</style>');
 line(227,'Daylight','Day');
 replace(229,229,'<button id="sunset"><svg viewBox="0 0 24 24"><path d="M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2M21 6l-2 2"/></svg>Sunset</button></div>');
 replace(231,231,`<div class="picks" id="runners"><button id="hawk"><svg viewBox="0 0 28 28"><path fill="#e62a43" d="M4 12Q4 1 14 1T24 12Q24 23 14 27Q4 23 4 12Z"/><path fill="white" stroke="#170f26" stroke-width="1.6" d="M5 9Q6 21 13 16L5 9M23 9Q22 21 15 16L23 9"/></svg>Relay</button><button id="iris"><svg viewBox="0 0 28 28"><path fill="#f8f8ff" stroke="#cd247d" d="M2 24Q2 3 14 1Q26 3 26 24L18 22L14 26L10 22Z"/><path fill="#abfcff" stroke="#cb0860" stroke-width="1.35" d="M6 10Q6 20 13 16Q10 10 6 10M22 10Q22 20 15 16Q18 10 22 10"/></svg>Prism</button></div>`);
 replace(236,237,`<div id="help"><div id="keys"><span id="keyhelp"></span><kbd>W</kbd> Run &nbsp; <kbd>A</kbd> <kbd>D</kbd> Steer &nbsp; <kbd>S</kbd> Brake<br><kbd>E</kbd> Swing &nbsp; <kbd>G</kbd> Glide &nbsp; <kbd>Q</kbd> Dive &nbsp; <kbd>X</kbd> Zip<br><kbd>Space</kbd> Jump / pull up &nbsp; <kbd>Shift</kbd> Boost<br><kbd>Tab</kbd> Map &nbsp; <kbd>O</kbd> Settings &nbsp; <kbd>Esc</kbd> Pause</div>
 <div id="padHelp"></div><div id="mhelp">Drag to steer. Hold Swing to catch a line.<br>Hold Jump during a swing for extra height.</div></div></div>`);
 line(247,'<div id="mobile" hidden>','<div id="mobile" hidden><button id="movePad" class="touch extraTouch">RUN</button><button id="dashPad" class="touch extraTouch">BOOST</button><button id="wingPad" class="touch extraTouch">GLIDE</button>');
 line(245,'width="190" height="190"','width="256" height="256" aria-label="Nearby streets and landmarks"');
 after(249,`<button id="settings" title="Flight settings (O)" aria-label="Settings"><svg viewBox="0 0 24 24"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg></button>`);
 after(254,read('ui.html'));
 after(255,`window.addEventListener('error',e=>{
 let box=document.getElementById('loadState');
 if(box&&!box.hidden){document.getElementById('loadText').textContent='Unable to start. Check hardware acceleration, then retry. '+e.message;let btn=document.getElementById('reloadGame');btn.hidden=false;btn.onclick=()=>location.reload()}
 });`);
 after(264,`let heroIndex=runner,isNight=theme===2,optionsOpen=false;
 // Day and sunset share the same building atlas. The sky, grading and
 // shadow direction are independent of the optional illustrated suits.
 const lighting=['day','night','sunset'];
 let lightMode=theme===2?1:0;
 try{const saved=JSON.parse(localStorage.getItem('kestrelHudson'));if(lighting.includes(saved?.light))lightMode=lighting.indexOf(saved.light)}catch{}
 theme=lightMode===1?2:1;
 const isSunset=()=>theme===1&&lightMode===2;
 function chooseLight(i){
   lightMode=i;theme=i===1?2:1;configure()
 }
 const prefs={paint:true,clearView:true,autoGlide:true,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,reducedFX:false,windSwitch:true};
 try{const saved=JSON.parse(localStorage.getItem('kestrelFlightV2'));for(const key in prefs)if(typeof saved?.[key]==='boolean')prefs[key]=saved[key]}catch{}`);
 after(1410,'resetFlight();clearCaptions();r.lastChart=-1;');
 line(1426,'!cityMode()', "state!=='playing'||!cityMode()");
 after(2231,['math.js','rig.js','air.js','linejump.js'].map(read).join('\n'));
 line(2594,'lastSide=1','lastSide=1;heroes.reset();clearInterpolation()');
 replace(2599,2599,' for(let m of arc.enemies){');
 replace(2742,2908,`function draw(a,dt){
 if(inArena())fighters(a);
 heroes.draw(a,dt);wake.draw(a);
 if(inArena()||!route?.zip&&(!rope||!heroes.stats.hand))return;
 nv=ni=0;palette();
 const zip=route?.zip;
 for(const hand of (zip?heroes.tips:[heroes.stats.hand])){
 const cableStart=[hand.x,hand.y-1,hand.z];
 const target=zip?[zip.target.x-route.x,zip.target.y-p.y,zip.target.z-route.z]:[rope.x-p.x,rope.y-p.y,rope.z-p.z];
 if(zip){
   const yaw=route.theta,ox=target[0],oz=target[2];
   target[0]=ox*cos(yaw)-oz*sin(yaw);target[2]=oz*cos(yaw)+ox*sin(yaw);
 }
 const age=zip?zip.age:rope.age;
 // Recheck from the animated wrist, which can be an arm's length away
 // from the controller. Clip the drawn fiber on the near face if the
 // hand grazes a ledge during the interpolated frame between sweeps.
 let clearance=1;
 if(route){
   const [sx,sz]=townPoint(hand.x,hand.z),y=p.y+cableStart[1];
   const [ex,ez]=townPoint(target[0],target[2]),dy=p.y+target[1]-y;
   clearance=flightRay(route.near,sx,y,sz,ex-sx,dy,ez-sz);
   if(clearance<.99999){
     for(let j=0;j<3;j++)target[j]=mix(cableStart[j],target[j],clearance)
   }
 }
 const load=zip?1:clamp(rope.tension||0);
 const impulse=clearance>.999?Math.exp(-age*13)*(1-.68*load):0;
 const tint=prefs.paint?[1.31,1.28,1.53]:runner?cyan:lit;
 let last=cableStart;
 if(len(sub(target,last))<.04)continue;
 const direction=unit(sub(target,last)),basis=abs(direction[2])>.93?X:Z;
 const across=unit(cross(direction,basis)),normal=cross(direction,across);
 const count=tier?24:13;
 for(let i=1;i<=count;i++){
   let u=i/count,b=lerp(cableStart,target,u),phase=22*u-43*age;
   const ripple=sin(PI*u)*impulse;
   b=add(add(b,across,.39*ripple*cos(phase)),normal,.31*ripple*sin(phase));
   b[1]-=sin(u*PI)*.043*(1-load)*clearance;
   let radius=.0093+len(b)*.00084+.0018*load;
   loft(last,b,basis,[[0,radius],[1,radius*1.05]],impulse>.17&&i%3===0?white:tint,7);
   last=b
 }
 if(clearance>.999&&tier&&age<.25&&!prefs.reducedFX){
   // Loose strands tighten toward the core during the initial catch.
   for(let j=0;j<3;j++){
     const t=j*2.094+.36,flute=add(mul(across,cos(t)),normal,sin(t));
     const end=lerp(cableStart,target,.19+.056*j);
     loft(cableStart,end,flute,[[0,.005],[.43,.009,0,0,.22*impulse],[1,.002]],tint,5)
   }
 }
 ball(target,[X,Y,Z],.131,.131,.131,tint);
 }
 upload(a,p.x,p.y,p.z,false)
 }`);
 after(2920,read('gamepad.js')+'\n'+read('runtime.js')+'\n'+read('sim.js'));
 after(2922,'if(!init){meter.auto=false;meter.load=meter.fast=meter.slow=0}');
 after(2926,'markQuality();');
 replace(249,249,at(249).replace('</div>','<button id="presetAuto">Auto<small>Adjust to sustained frame load</small></button></div>'));
 replace(755,755,at(755).replace('gl.drawArrays','meter.calls++;meter.tri++;gl.drawArrays'));
 replace(2914,2914,at(2914).replace('gl.drawElements','meter.calls++;meter.tri+=ni/3;gl.drawElements'));
 replace(1743,1743,at(1743).replace('function draw(b,n,z){','function draw(b,n,z){meter.calls++;meter.tri+=n/3;'));
 after(2941,'syncPlayer();');
 replace(2942,2942," for(const [i,id] of lighting.entries())$(id).setAttribute('aria-pressed',String(i===lightMode));");
 line(2945,'{theme,runner,assist}','{theme,runner,assist,light:lighting[lightMode]}');
 replace(2951,2951,"for(const [i,id] of lighting.entries())$(id).onclick=()=>chooseLight(i);");
 line(3222,'theme:0','theme:1');
 replace(3231,3231,`try{
  const r=JSON.parse(localStorage.getItem(sigKey));
  if(r&&Number.isInteger(r.ch)&&chapters[r.ch]&&Number.isInteger(r.open)&&r.open>=r.ch&&r.open<chapters.length){
    record.ch=r.ch;record.open=r.open;
    if(Number.isInteger(r.wave)&&r.wave>=0&&r.wave<(chapters[r.ch].waves?.length||1))record.wave=r.wave;
    if(Number.isInteger(r.done)&&r.done>=0&&r.done<=3)record.done=r.done;
    if(Number.isSafeInteger(r.falls)&&r.falls>=0)record.falls=r.falls
  }
 }catch{}`);
 after(3789,`
 addEventListener('resize',()=>{
   if(!back||!$('loadState').hidden)return;
   if(mapOpen)paintChart(true);
   if(state==='paused'||state==='result'||arc?.paused||arc?.phase==='dead'||optionsOpen||mapOpen){
     if(!arc&&route)camera(.2);
     if(arc&&!driving())arcCamera(.2);
     paint(cam,time,0,0);if(arc)arcFX();else overlay()
   }
 });
 `);
 line(3784,"'RISE'","'JUMP'");
 after(3784,"$('brake').textContent='BRAKE';$('openChart').textContent=small()?'City map':'City map · Tab';");
 after(3757,"if(cue.textContent&&document.body.classList.contains('usingPad'))cue.textContent=padControl.guide(cue.textContent)");
 replace(3796,3796,at(3796).replace('ping(240,88,.48);','').replace('p.prep=.255','p.prep=.32')
   .replace(/tip\(small\(\).*?,3\.5\)/,"if(!prefs.clearView)tip(padControl.guide(small()?'Hold SWING + JUMP to launch high':'Hold E to swing  •  Hold Space for a high launch'),3.5)"));
 replace(4017,4072,'');replace(4085,4122,'');
 after(4130,`if(!back||!$('loadState').hidden)return;
 if(optionsOpen){if(k==='Escape'&&!e.repeat)options(false);return}
 if(!mapOpen&&k==='KeyO'&&!e.repeat){options(true);return}`);
 line(4135,'windMode=1-windMode;', "windMode=1-windMode;prefs.windSwitch=$('windSwitch').checked=!!windMode;savePrefs();");
 after(4149," if(k==='KeyX'&&route&&state==='playing'){askZip();return}");
 replace(4151,4151,"");
 replace(4152,4152," if(k==='KeyT'){chooseLight((lightMode+1)%3);if(state==='playing')tip(['Day','Night','Sunset'][lightMode],.8)}");
 replace(4153,4153," if(k==='KeyV')selectHero(1-runner);");
 line(4154,"if(k==='KeyG')streetStart();",'');
 replace(4157,4157," if(k==='KeyC'){if(route)recenterFlight();else orbit=(orbit+1)%4}");
 line(4176,'drag={origin:',"drag={look:e.button===2,origin:");
 line(4178,'route.yawInput+=',"if(drag.look)route.orbitInput+=clamp((e.clientX-drag.prevX)*6/innerWidth,-1,1);else route.yawInput+=");
 replace(4181,4181,`function packMarkup(){
   const root=document.documentElement.cloneNode(true);
   root.querySelector('#loadState').hidden=false;
   for(let id of ['optionsSheet','signal','cityChart','qList','board','debrief'])root.querySelector('#'+id).hidden=true;
   root.querySelector('#quality').setAttribute('aria-expanded','false');
   return '<!DOCTYPE html>'+root.outerHTML;
 }`);
 line(4200,'bundleMarkup.replace','packMarkup().replace');
 replace(4208,4209,"$('play').textContent='Loading…';\n"+read('UI.js'));
};
