let wasPlaying=false,optionReturn;
function options(on){
 if(on===optionsOpen)return;
 optionsOpen=on;
 gameAudio.stop();
 if(on){
   $('previewVoice').textContent='▶ '+label('Hero');
   optionReturn=document.activeElement;wasPlaying=state==='playing'&&(!arc||!arc.paused);
   held={};drag=null;qualityMenu(false);
   if(wasPlaying){if(arc)arcPause();else pause()}
   $('optionsSheet').hidden=false;$('optClose').focus();$('optionPage').scrollTop=0;
 }else{
   $('optionsSheet').hidden=true;last=performance.now();
   if(wasPlaying&&!document.hidden&&document.hasFocus()){if(arc?.paused)arcPause();else if(state==='paused')start()}
   optionReturn?.focus?.({preventScroll:true})
 }
}
$('settings').onclick=()=>options(true);
$('optClose').onclick=()=>options(false);
$('optionsSheet').onclick=e=>{if(e.target===$('optionsSheet'))options(false)};
$('optionsSheet').onkeydown=e=>{
 if(e.code==='Escape'){e.preventDefault();e.stopPropagation();options(false)}
 else if(e.key==='Tab'){
 let els=[...$('optionPage').querySelectorAll('input:not([hidden]),button:not(:disabled)')],first=els[0],end=els.at(-1);
 if(e.shiftKey&&document.activeElement===first){end.focus();e.preventDefault()}
 else if(!e.shiftKey&&document.activeElement===end){first.focus();e.preventDefault()}
 }
}
function savePrefs(){try{localStorage.setItem('kestrelFlightV2',JSON.stringify(prefs))}catch{}}
function setAppearance(){
 document.body.toggleAttribute('data-ink',prefs.paint);
 document.body.toggleAttribute('data-quiet',prefs.clearView)
}
setAppearance();
for(let key of ['autoGlide','reducedMotion','reducedFX','windSwitch','paint','clearView']){
 const el=$(key);el.checked=prefs[key];el.onchange=()=>{
   prefs[key]=el.checked;windMode=Number(prefs.windSwitch);savePrefs();setAppearance();
   if(key==='paint'&&back){environment();paint(cam,time,0,.001)}
 }
}
$('zipPad').onpointerdown=e=>{e.preventDefault();askZip()};
windMode=Number(prefs.windSwitch);
$('saveOut').onclick=()=>{
 let a=document.createElement('a'),blob=new Blob([JSON.stringify({edition:'open-skies-2',record,times,best})],{type:'application/json'});
 a.href=URL.createObjectURL(blob);a.download='Kestrel-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
$('saveIn').onclick=()=>$('saveFile').click();
$('saveFile').onchange=async function(){
 try{
  const f=this.files[0];if(!f||f.size>12000)throw Error();
  const data=JSON.parse(await f.text()),r=data.record;
  if(data.edition!=='open-skies-2'||![r.ch,r.open,r.wave,r.done,r.falls].every(v=>Number.isInteger(v)&&v>=0)||
     r.ch>r.open||r.open>4||r.done>3||r.wave>=(chapters[r.ch].waves?.length||1)||!Array.isArray(data.times)||data.times.length!==4)throw Error();
  if(r.ch*4+r.wave>record.ch*4+record.wave){record.ch=r.ch;record.wave=r.wave}
  record.open=Math.max(record.open,r.open);record.done|=r.done;record.falls=Math.max(record.falls,r.falls);
  data.times.forEach((n,i)=>{if(Number.isFinite(n)&&n>0&&n<=jobs[i].time&&(!times[i]||times[i]>n))times[i]=n});
  if(Number.isFinite(data.best)&&data.best>best)best=Math.floor(data.best);
  storeArc();localStorage.setItem('KestrelBlackout1',JSON.stringify(times));localStorage.setItem('kestrelBest',best);
  if(!arc)updateMenu();$('saveMsg').textContent='Progress merged.'
 }catch{$('saveMsg').textContent='Could not load that save. Choose a Kestrel save JSON.'}
 this.value=''
};
for(const [id,key] of [['movePad','Forward'],['dashPad','ShiftLeft'],['wingPad','Glide']])control(id,key);
for(let btn of document.querySelectorAll('.touch')){
 btn.addEventListener('pointerdown',()=>btn.toggleAttribute('data-held',true));
 btn.addEventListener('lostpointercapture',()=>btn.removeAttribute('data-held'))
}
let heroRequest=0;
function selectHero(i){
 const request=++heroRequest;
 if(!heroes.current(i)){
   const label=$(i?'iris':'hawk');
   label.style.opacity='.6';label.setAttribute('aria-busy','true');
   if(state==='playing')tip('Loading hero…',2);
   heroes.ensure(i+(tier===0?2:0)).then(()=>{
     if(heroRequest===request)selectHero(i)
   }).catch(()=>{if(heroRequest===request){label.lastChild.data='Retry '+(i?'Prism':'Relay');label.title='Could not load hero. Select again to retry.'}})
     .finally(()=>{label.style.opacity='';label.removeAttribute('aria-busy')});
   return
 }
 const button=$(i?'iris':'hawk');
 if(button.title==='Could not load hero. Select again to retry.'){button.title='';button.lastChild.data=i?'Prism':'Relay'}
 showMeter();
 gameAudio.changeHero();
 runner=i;syncPlayer();wake.reset();clearCaptions();
 if(!arc)configure(false);else{
   try{localStorage.setItem('kestrelHudson',JSON.stringify({theme:arc.original,runner,assist,light:lighting[lightMode]}))}catch{}
   arcUI(true)
 }
 if(state==='playing'&&!arc)tip(runner?'Prism':'Relay',.9);
 if(state==='paused'||arc?.paused)paint(cam,time,0,.001)
}
for(const [i,id] of ['hawk','iris'].entries())$(id).onclick=()=>selectHero(i);
$('reloadGame').onclick=()=>location.reload();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatalLoad('Graphics context lost. Retry to reload your last saved checkpoint.')});
function fatalLoad(message){
 gameAudio.stop();
 $('loadState').hidden=false;$('loadText').textContent=message;$('reloadGame').hidden=false;
}
async function loadGame(){
 try{
   const images=[sky,walls,ads,shops,horizon,midnight,nightwall,facade,garage,retailMap,showArt,wallArt,shopArt];
   let done=0,index=0;
   const progress=()=>{if($('reloadGame').hidden)$('loadText').textContent='Loading New York · '+done+' / '+(images.length+1)};
   progress();
   async function decode(){
     while(index<images.length){
       const im=images[index++];
       try{await im.decode()}catch(e){
         if(![showArt,wallArt,shopArt].includes(im))throw e;
         im.src=facade.src;await im.decode()
       }
       done++;progress()
     }
   }
   await Promise.all([heroes.boot().then(()=>{done++;progress()}),decode(),decode()]);
   $('loadText').textContent='Preparing first frame…';
   gl.activeTexture(gl.TEXTURE0);
   fleetTex=tex(garage);shadeTex=shadows();environment();camera(1);ui();
   paint(cam,time,0,0);$('loadState').hidden=true;last=performance.now();requestAnimationFrame(loop);
 }catch(e){console.error(e);fatalLoad('Unable to start the city. '+(e.message||'Check graphics acceleration or reload the complete file.'))}
}
loadGame();
