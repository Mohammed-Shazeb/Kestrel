// Browser standard gamepad positions. Keep digital inputs separate from real
// keyboard state so changing devices never releases a key someone is holding.
const padControl=(()=>{
 let index=-1,previous=0,active=false,focus=null,repeatAt=0,lastDir=-1;
 let symbols=false,connected=false,block=0,menuId='',usePad=false;
 const api={steer:0,keys:null,poll,guide,lastInputAt:-Infinity};
 const visible=e=>e&&!e.disabled&&e.getClientRects().length>0;
 const down=(value,n)=>!!(value&(1<<n));
 const names=()=>symbols?['✕','○','□','△','L1','R1','L2','R2','Share','Options']:['A','B','X','Y','LB','RB','LT','RT','View','Menu'];
 function guide(text){
   if(!usePad)return text;
   const n=names(),map={E:n[7],J:n[2],K:n[1],L:n[3],Space:n[0],Shift:n[5],W:'Left stick'};
   return text.replace(/A or D|A \/ D|A and D|WASD or drag/g,'Left stick')
     .replace(/\b(E|J|K|L|Shift|Space|W)\b/g,k=>map[k])
 }
 function setFocus(e){
   if(e===focus)return;
   focus?.removeAttribute('data-pad-focus');
   focus=e;
   if(e){
     e.setAttribute('data-pad-focus','');
     e.focus({preventScroll:true});
     e.scrollIntoView({block:'nearest',inline:'nearest'})
   }
 }
 function advertise(on){
   if(usePad===on)return;
   usePad=on;
   document.body.classList.toggle('usingPad',on);
   if(!on){setFocus(null);return}
   const n=names();
   $('padHelp').innerHTML='<kbd>'+n[7]+'</kbd> Swing &nbsp; <kbd>'+n[0]+'</kbd> Jump / high launch<br><kbd>'+n[2]+'</kbd> Zip &nbsp; <kbd>'+n[1]+'</kbd> Dive &nbsp; <kbd>'+n[3]+'</kbd> Glide<br><kbd>'+n[5]+'</kbd> Boost &nbsp; <kbd>'+n[6]+'</kbd> Brake<br><kbd>'+n[8]+'</kbd> Map &nbsp; <kbd>'+n[9]+'</kbd> Pause';
 }
 function idle(){
   api.keys=null;api.steer=0;lastDir=-1;block=0;previous=0;index=-1;
   const stop=active&&state==='playing'&&!document.hidden&&!optionsOpen&&!mapOpen;
   active=false;advertise(false);
   if(stop){if(arc){if(!arc.paused)arcPause()}else pause()}
 }
 addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===index)idle()});
 for(const event of ['pointerdown','keydown'])addEventListener(event,()=>{advertise(false);active=false;api.keys=null;api.steer=0},true);
 function moveFocus(group,start,dir,accept,key){
   const items=[...group.querySelectorAll('button:not([disabled]),input:not([type=file])')].filter(visible);
   if(!items.length)return;
   if(key!==menuId||!items.includes(focus))setFocus(items.find(e=>e.matches(start))||items[0]);
   menuId=key;
   if(accept){
     const el=focus;
     if(el.type!=='range')el.click();
     return
   }
   if(dir<0)return;
   if(focus.type==='range'&&dir>=14){
     if(dir===15)focus.stepUp(5);else focus.stepDown(5);
     focus.dispatchEvent(new Event('input',{bubbles:true}));
     focus.dispatchEvent(new Event('change',{bubbles:true}));return
   }
   const rect=e=>{
     const {x,y,width:w,height:h}=e.getBoundingClientRect();
     return [x+w*.5,y+h*.5]
   };
   const [x,y]=rect(focus);let cost=Infinity,next;
   for(const e of items){
     const [u,v]=rect(e),dx=u-x,dy=v-y;
     const distance=(dir>13?dx:dy)*(dir===12||dir===14?-1:1);
     const across=Math.abs(dir>13?dy:dx);
     if(distance<5||across>distance*2.2+36)continue;
     const n=distance+across*1.7;
     if(n<cost){next=e;cost=n}
   }
   const i=items.indexOf(focus),delta=dir===12||dir===14?-1:1;
   setFocus(next||items[(i+delta+items.length)%items.length])
 }
 function axis(value){
   const n=Number.isFinite(value)?value:0;
   return Math.sign(n)*clamp((Math.abs(n)-.17)/.83)
 }
 function poll(dt,now){
   api.keys=null;api.steer=0;
   if(!navigator.getGamepads||document.hidden||!document.hasFocus()||!back||!$('loadState').hidden)return;
   let pads;
   try{pads=navigator.getGamepads()}catch{if(connected)idle();connected=false;return}
   let selected=null,bits=0,x=0,y=0,rx=0,ry=0;
   for(const pad of pads){
     if(!pad||pad.connected===false||pad.buttons.length<2)continue;
     const axes=pad.axes;
     const a=axis(axes[0]),b=axis(axes[1]),c=axis(axes[2]),d=axis(axes[3]);
     let mask=0;
     for(let j=0;j<Math.min(17,pad.buttons.length);j++){
       const k=pad.buttons[j];if(k.pressed||k.value>.32)mask|=1<<j
     }
     if(selected&&!mask&&Math.max(abs(a),abs(b),abs(c),abs(d))<.12&&pad.index!==index)continue;
     selected=pad;bits=mask;x=a;y=b;rx=c;ry=d;
     if(mask||Math.max(abs(a),abs(b),abs(c),abs(d))>.12)break
   }
   if(!selected){if(connected)idle();connected=false;return}
   connected=true;
   if(index!==selected.index){
     index=selected.index;previous=0;block=0;
     symbols=/054c|wireless controller|dualsense|dualshock|playstation/i.test(selected.id);
     if(usePad)advertise(false)
   }
   const edge=bits&~previous;previous=bits;block&=bits;
   const engaged=!!(edge||bits)||Math.max(abs(x),abs(y),abs(rx),abs(ry))>=.12;
   if(engaged)api.lastInputAt=performance.now();
   if(!usePad&&!engaged)return;
   advertise(true);
   const hit=n=>down(edge,n),hold=n=>down(bits&~block,n);
   let dir=down(bits,12)?12:down(bits,13)?13:down(bits,14)?14:down(bits,15)?15:
      Math.max(abs(x),abs(y))<.48?-1:abs(y)>abs(x)?(y>0?13:12):(x>0?15:14);
   if(dir===lastDir&&now<repeatAt)dir=-1;
   else{repeatAt=now+(dir===lastDir?155:360);lastDir=dir}
   const ok=hit(0),cancel=hit(1),menuPressed=hit(9);
   // Buttons used to accept a menu item may not also fire in the new scene.
   const menuInput=()=>{block|=bits&15;active=false};
   const prompt=$('statsAsk');
   if(visible(prompt)){
     menuInput();moveFocus(prompt,'#statsNo',dir,ok,'consent');return
   }
   if(optionsOpen){
     menuInput();if(cancel||menuPressed){options(false);return}
     moveFocus($('optionPage'),'#optClose',dir,ok,'settings');return
   }
   if(mapOpen){
     menuInput();
     if(hit(8)||cancel||menuPressed){toggleChart(false);return}
     if(dir>=12){
       const n=cityPlaces.length,delta=dir===12||dir===14?-1:1;
       nyChoose(((pin?.place??(delta<0?0:-1))+delta+n)%n);
       setFocus($('places').children[pin.place])
     }
     if(hit(4)||hit(5))$(hit(4)?'zoomOutNY':'zoomInNY').click();
     if(hit(3))$('fitNY').click();
     if(ok){if(pin)doDrop(pin.x,pin.z);else{nyChoose(0);setFocus($('places').children[0])}}
     return
   }
   if(typeof skylineTour!=='undefined'&&skylineTour){
     menuInput();if(cancel)stopTour();else if(ok||menuPressed)$('viewPause').click();else if(dir>=14)tourCut(tourIndex+(dir===14?-1:1));return
   }
   if(arc){
     if(arc.phase==='talk'&&!arc.paused){
       menuInput();if(menuPressed)arcPause();else if(ok||hit(2)||cancel)nextLine(cancel);return
     }
     if(arc.paused||['choice','chapters','ending','dead'].includes(arc.phase)){
       menuInput();
       if(cancel||menuPressed){arcKey('Escape');return}
       moveFocus($('sequence'),'.prime',dir,ok,arc.paused?'pause':arc.phase);return
     }
   }else if(state!=='playing'){
     menuInput();
     if(!$('qList').hidden){
       if(cancel)qualityMenu(false);else moveFocus($('qList'),'[aria-pressed=true]',dir,ok,'graphics');
       return
     }
     if(state==='result'){
       if(cancel)home();else moveFocus($('debrief'),'button',dir,ok||menuPressed,'result');return
     }
     if(menu==='board'){
       if(cancel)home();else if(ok||menuPressed)launch(selection);
       else if(dir>=12){selection=(selection+(dir===12||dir===14?3:1))%4;updateMenu()}
       return
     }
     if(menuPressed||cancel&&state==='paused'){start();return}
     if(hit(3)){options(true);return}
     if(hit(4)||hit(5)){chooseLight((lightMode+(hit(4)?2:1))%3);return}
     if(hit(2)){selectHero(1-runner);return}
     moveFocus($('panel'),'#play',dir,ok,'main'+state);return
   }
   setFocus(null);menuId='';
   if(watching){if(menuPressed||cancel)home();return}
   active=true;
   if(menuPressed){if(arc)arcPause();else pause();return}
   if(hit(8)&&route&&!arc){toggleChart(true);return}
   const keys={};api.keys=keys;
   if(hold(7))keys.KeyE=true;
   if(hold(0))keys.Space=true;
   if(hold(5)||hold(10))keys.ShiftLeft=true;
   if(route&&!arc){
     api.steer=x;
     if(y<-.12)keys.KeyW=true;
     if(y>.28||hold(6))keys.KeyS=true;
     if(hold(1))keys.KeyQ=true;
     if(hold(3))keys.KeyG=true;
     if(ok)roamJump();
     if(hit(2))askZip();
     if(hit(4)||hit(11))recenterFlight();
     if(rx)route.orbitInput+=rx*dt*3.1;
     if(ry)route.pitchInput=clamp((route.pitchInput||0)+ry*dt*1.75,-.56,.72);
     if(hit(12))selectHero(1-runner);
     if(hit(15))chooseLight((lightMode+1)%3)
   }else{
     if(x<-.12)keys.KeyA=true;if(x>.12)keys.KeyD=true;
     if(y<-.12)keys.KeyW=true;if(y>.12||hold(6))keys.KeyS=true;
     if(arc){
       if(hold(2))keys.KeyJ=true;
       if(hit(2))arcAction('strike');
       if(cancel)arcAction('roll');
       if(hit(3))arcAction('pulse');
       if(ok){if(driving())jump();else arcAction('leap')}
     }else{
       if(hold(2))keys.KeyX=true;
       if(ok)jump()
     }
   }
 }
 return api
})();
