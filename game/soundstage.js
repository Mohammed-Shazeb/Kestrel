// The sample bank stays inside the offline page. Create a single audio graph
// on a gesture and reuse the decoded buffers for the life of this tab.
const gameAudio=(()=>{
 const storage='kestrelAudioV1', levels={voiceLevel:94,effectLevel:84,cityLevel:72};
 let muted=false,context=null,master,foley,unavailable=false,ready=Promise.resolve();
 const buffers={},captions={},channels={},playing=new Set();
 let generation=0,voice=null,previous={},nextWeb=0,firstCast=true;
 let nextLine=0,nextEffort=0,nextFoot=0,used={};
 try{
   const saved=JSON.parse(localStorage.getItem(storage));
   muted=saved?.muted===true;
   for(const id in levels)if(Number.isInteger(saved?.[id]))levels[id]=clamp(saved[id],0,100)
 }catch{}
 function note(text){
   $('audioNote').textContent=text;
   $('audioNote').hidden=!text
 }
 function mixSettings(save=false){
   $('audioMute').checked=muted;
   for(const id in levels){
     const el=$(id);
     el.value=levels[id];el.nextElementSibling.value=levels[id]+'%';
     if(channels[id])channels[id].gain.setTargetAtTime(levels[id]/100,context.currentTime,.012)
   }
   $('previewVoice').disabled=muted||!levels.voiceLevel;
   $('previewWeb').disabled=muted||!levels.effectLevel;
   if(master)master.gain.setTargetAtTime(muted?0:.94,context.currentTime,.008);
   if(save)try{localStorage.setItem(storage,JSON.stringify({...levels,muted}))}catch{}
 }
 function unlock(e){
   if(e&&!e.isTrusted||muted||unavailable)return;
   try{
     if(!context){
       const AudioEngine=window.AudioContext||window.webkitAudioContext;
       context=new AudioEngine({latencyHint:'interactive'});
       master=context.createGain();master.connect(context.destination);
       const limiter=context.createDynamicsCompressor();
       limiter.threshold.value=-6;limiter.knee.value=5;limiter.ratio.value=12;
       limiter.attack.value=.002;limiter.release.value=.115;limiter.connect(master);
       for(const id in levels){
         const channel=channels[id]=context.createGain();
         channel.gain.value=levels[id]/100;channel.connect(limiter)
       }
       mixSettings();
       const bank=JSON.parse($('recordings').textContent);
       const clips=Object.entries(bank).sort(([a],[b])=>Number(['web','relayWoo','prismGo'].includes(b))-Number(['web','relayWoo','prismGo'].includes(a)));
       async function decodeClips(){while(clips.length){
         const [id,clip]=clips.shift();
         try{
           captions[id]=clip.text;
           const bytes=Uint8Array.from(atob(clip.mp3),c=>c.charCodeAt(0));
           buffers[id]=await context.decodeAudioData(bytes.buffer)
         }catch{note('Some recordings could not be decoded. Try reloading in Chrome or Edge.')}
       }}
       ready=Promise.all([decodeClips(),decodeClips(),decodeClips()]);
       foley=createFoley(context,channels.effectLevel,channels.cityLevel)
     }
     if(context.state==='suspended'||context.state==='interrupted'){
       context.resume().catch(()=>note('Tap the game to enable sound.'))
     }
   }catch{
     unavailable=true;
     note('Audio unavailable in this browser. You can still play with captions.')
   }
 }
 function sample(id){
   if(!buffers[id]||muted)return null;
   const web=id==='web',bus=web?'effectLevel':'voiceLevel';
   if(!levels[bus])return null;
   const src=context.createBufferSource(),trim=context.createGain();
   src.buffer=buffers[id];
   trim.gain.value=web?.89:1;
   src.connect(trim).connect(channels[bus]);
   const sound={src,trim,web};
   playing.add(sound);
   src.onended=()=>{
     playing.delete(sound);
     if(voice===sound)voice=null;
     src.disconnect();trim.disconnect()
   };
   src.start();
   return sound
 }
 function fade(sound){
   const t=context.currentTime;
   sound.trim.gain.setTargetAtTime(0,t,.004);
   sound.src.stop(t+.022);
   playing.delete(sound);
   if(voice===sound)voice=null
 }
 function stop(){
   generation++;
   for(const sound of playing)fade(sound);
   foley?.stop()
 }
 function reset(){
   stop();
   previous={};nextWeb=nextLine=nextEffort=nextFoot=0;used={};
   firstCast=true
 }
 function changeHero(){
   if(voice)fade(voice);
   nextLine=nextEffort=0;
   firstCast=true
 }
 function mute(){
   muted=!muted;
   if(muted)stop();else unlock();
   mixSettings(true);
   if(state==='playing'&&!optionsOpen&&!arc&&!mapOpen)tip(muted?'Sound off':'Sound on',1)
 }
 function preview(id){
   stop();unlock();
   const requested=generation;
   ready.then(()=>{if(optionsOpen&&generation===requested&&!document.hidden)sample(id)})
 }
 for(const event of ['pointerdown','pointerup','keydown','click'])addEventListener(event,unlock,true);
 addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 $('audioMute').onchange=mute;
 for(const id in levels)$(id).oninput=()=>{
   levels[id]=Number($(id).value);
   if(!levels[id])for(const sound of playing)if((sound.web?'effectLevel':'voiceLevel')===id)fade(sound);
   mixSettings(true)
 };
 $('previewVoice').onclick=()=>preview(runner?'prismGo':'relayWoo');
 $('previewWeb').onclick=()=>preview('web');
 mixSettings();

 // Only active gameplay can emit a cue. Menus and story conversations stay
 // quiet, even if a decode finishes after a reset or a change of scene.
 function active(){
   return !!foley&&!muted&&state==='playing'&&!optionsOpen&&!mapOpen&&!document.hidden&&
     (!arc||!arc.paused&&['fight','chase','clear','final'].includes(arc.phase))
 }
 function cast(){
   if(!active())return;
   const now=context.currentTime;
   if(now<nextWeb)return;
   nextWeb=now+.085;
   if(levels.effectLevel){
     if(buffers.web)sample('web');
     else{
       const requested=generation;
       ready.then(()=>{
         if(generation===requested&&active()&&context.currentTime-now<.25)sample('web')
       })
     }
   }
   if(firstCast&&!arc){
     firstCast=false;
     react(['relayWoo','relayAgain'],['prismHere','prismGo'])
   }
 }
 // Use the audio clock, so time dilation or a low frame rate never piles up
 // speeches. Prefer the least recently heard take within each action.
 function react(relay,prism,effort=false){
   if(voice||dialog||!levels.voiceLevel||watching)return false;
   const now=context.currentTime;
   if(now<nextEffort||!effort&&now<nextLine)return false;
   let id;
   for(const name of runner?prism:relay){
     if(!buffers[name]||now-(used[name]??-100)<(effort?7:32))continue;
     if(!id||(used[name]??-100)<(used[id]??-100))id=name
   }
   if(!id)return false;
   voice=sample(id);
   if(!voice)return false;
   used[id]=now;
   nextEffort=now+(effort?2.4:4.2);
   if(!effort)nextLine=now+10.5;
   if(!effort&&captions[id]&&route&&!arc&&!call&&!clean){
     showStreetLine({priority:1,lines:[['Hero',captions[id]]]});
     dialog.until=elapsed+Math.max(1.45,buffers[id].duration+.26)
   }
   return true
 }
 function contact(hero,heavy,counter){
   if(!active())return;
   foley.hit(hero?'hurt':'punch',heavy?1:.65);
   if(hero){
     if(arc.hero.hp>30&&used.relayHurt!=null&&!runner)react(['relayScrape','relayGood'],[]);
     react(['relayHurt','relayHuh'],['prismHurt','prismInhale'],true)
   }else if(counter)react(['relayNailed'],['prismEasy']);
   else if(heavy)react(['relayHuh','relayBreath'],['prismHa','prismBreath'],true)
 }
 function frame(dt){
   if(!foley&&!muted)return;
   const r=route,m=arc?.hero,arena=!!arc&&!driving();
   const wings=r?.wings??(!ground&&!rope?p.spread||0:0);
   const water=!!r?.water;
   // Keep the last pose current even while muted. Unmuting after a long
   // descent should never replay the landing, boost or impact from it.
   const old=previous;
   previous=arena?{act:m.act,jump:m.jump,lift:m.lift,perfect:m.perfect,pulseHit:m.pulseHit}:
     {rope,age:rope?.age||0,zip:r?.zip,wings,wall:r?.wall,water,jump:p.jumpAt,landed:p.landed,
      vy:p.vy,surge:p.surge,boost:p.boosting,car:p.vehicleAt,hp:m?.hp};
   if(!active())return;
   const now=context.currentTime;
   foley.update(dt,{speed:p.v,vy:p.vy,altitude:p.y-1,tension:rope?.tension||0,
     wings,water,street:!arena,arena});
   if(arena){
     if(m.act==='roll'&&old.act!=='roll')foley.hit('dodge');
     if(m.jump&&!old.jump)foley.hit('jump');
     if(old.lift>.001&&!m.lift)foley.hit('land',.6);
     if(m.perfect&&!old.perfect)react(['relayClose','relayGood'],['prismClose']);
     if(m.pulseHit&&!old.pulseHit)foley.hit('boost');
     if(m.move>.45&&!m.lift&&now>=nextFoot){foley.hit('step',.52);nextFoot=now+.235}
     return
   }
   if(p.started&&firstCast&&elapsed>.07&&elapsed<1.2){
     firstCast=!react(['relayWoo'],['prismGo'])
   }
   if(p.jumpAt>=0&&p.jumpAt!==old.jump&&p.vy>0&&!rope&&!r?.zip)foley.hit('jump',.7);
   if(r?p.surge>=0&&p.surge!==old.surge:p.boosting&&!old.boost)foley.hit('boost');
   if(wings>.18&&!(old.wings>.18))foley.hit('wing');
   if(old.rope&&!rope){
     foley.hit('release',Math.max(.4,old.rope.tension||0));
     if(r?.flipDuration||!r&&p.trick)react(['relayNailed','relayAgain'],['prismEasy','prismNever'])
   }
   if(old.zip&&!r?.zip&&r?.launch>=elapsed-.1)react(['relayPulledOff','relayNailed'],['prismEasy']);
   if(p.vehicleAt!=null&&p.vehicleAt!==old.car)foley.hit('car',p.vehicleHit==='impact'?1:.48);
   if(water&&!old.water)foley.hit('land',.95);
   if(p.landed>=0&&p.landed!==old.landed&&ground&&!r?.carried){
     foley.hit('land',p.impact);
     if(p.impact>.82)react(['relayHurt','relayHuh'],['prismHurt','prismBreath'],true);
     else if(old.zip)react(['relayNailed'],['prismEasy'])
   }
   const pace=r?.wall>.45?Math.abs(p.vy):ground||water?p.v:0;
   if(pace>1.35&&now>=nextFoot){
     foley.hit('step',clamp(pace/10,.32,.88));
     nextFoot=now+clamp(1.43/pace,.144,.39)
   }
   if(!rope&&p.vy< -41&&p.clearance<27&&p.clearance>10)react(['relayWhoa'],['prismGasp'],true);
   if(old.vy<0&&p.vy>=0&&!ground&&(rope||wings>.5)&&p.clearance<9)
     react(['relayWipeout','relayClose'],['prismClose']);
   if(wings>.94&&old.wings<=.94)react(['relayCity','relayWild'],['prismNever']);
   if(rope&&rope.age>.29&&old.age<=.29){
     if(chain>=3)react(['relayPulledOff','relayInsane','relayAgain'],['prismNever','prismHere']);
     else if(p.v>43)react(['relayInsane','relayWoo'],['prismGo','prismHere']);
     if(rope.fast>.7)react(['relayInhale'],['prismGasp'],true)
   }
   if(r&&r.wall>.45&&old.wall<=.45)react(['relayBreath'],['prismBreath'],true);
   if(arc&&m.hp<old.hp)contact(true,true,false);
 }
 return {get context(){return context},get ready(){return ready},buffers,
   mute,frame,contact,cast,changeHero,reset,stop}
})();
