// Retire the original synthesizer, background music and speech timers.
// Recorded hero reactions and new foley share the simulation's lifecycle.
module.exports=function captions(replace,after,at){
  function edit(n,from,to=''){
    const result=at(n).replace(from,to);
    if(result===at(n))throw Error('Missing caption patch on line '+n);
    replace(n,n,result)
  }
  for(const [start,end=start] of [
    [80],[250,251],[2028,2080],[2968,2982],[3018],[3077],[3187,3210],
    [3291],[3298],[3378,3379],[3381],[3436],[3472,3474],[3498],[3794],
    [3876],[4125,4126],[4155]
  ])replace(start,end,'');
  edit(1024,',lastQuip=-10,airTrails=[],hornAt=0,carTimer=0',',airTrails=[]');
  edit(1406,/;if\(windGain\)[^}]+/,';clearCaptions();gameAudio.stop()');
  edit(1410,'dialog=null;lastQuip=-1;');
  after(1409,' gameAudio.reset();');
  edit(2957,'muted=false,audio,wind,windGain,');
  replace(2962,2962,' route=null;airTrails=[];clearCaptions();gameAudio.reset();');
  for(const line of [3041,3256,3802])edit(line,'audioStart();');
  // These calls are independent, unguarded statements with scalar arguments.
  for(const line of [1428,3058,3076,3084,3134,3263,3272,3302,3319,3330,3357,
    3448,3451,3457,3459,3499,3511,3810,3950,3953])edit(line,/\bping\([^)]*\);?/);
  replace(3413,3413,' turnTo(m,n);');
  edit(3773,"if(k==='KeyM')sound();if(k==='KeyB')toggleMusic();");
  edit(3783,"if(state!=='playing')hushVoices();");
  replace(3788,3788,' updateMenu();if(!playing)gameAudio.stop();');
  edit(3268,'a.phase=phase;', "a.phase=phase;if(!['fight','chase','clear','final'].includes(phase))gameAudio.stop();");
  after(3297,' if(a.paused)gameAudio.stop();');
  after(3319,' gameAudio.cast();');
  after(3362,' gameAudio.contact(isHero,k>=4||!m.hp||breakGuard,from.riposte);');
  after(4130," if(k==='KeyM'){if(!e.repeat)gameAudio.mute();return}");
  edit(4162,"if(k==='KeyM')sound();");
  replace(2104,2125,dialogue.toString().slice(dialogue.toString().indexOf('{')+1,-1))
};

function dialogue(){
  // Clock every line in simulation time. Pauses freeze playback and a manual
  // advance starts the next story line without waiting on browser callbacks.
  const durations=new Map();
  function captionDuration(text){
    let delay=durations.get(text);
    if(!delay){
      delay=Math.max(1.62,.86+text.length*.051,.62+text.trim().split(/\s+/).length*.33);
      durations.set(text,delay);
    }
    return delay
  }
  const streetLines={
    roof:[
      ['You want a ride or just the roof?','Just one block! I missed my stop.','Roof’s perfect. Great view.'],
      ['Is that my cab shaking?','That’s me. Five stars for the suspension.','I’m testing your shocks. You passed.'],
      ['Hey, easy on the paint!','Sorry! These shoes are new.','No scratches. I checked.'],
      ['Are we stopping for a photo?','Next light. I’ll do the pose.','Keep driving. My good side’s on the left.']
    ],
    brush:[
      ['Whoa, watch the mirror!','Still there! My bad.','Right. A little more elbow room.'],
      ['You almost took my coffee!','That would be a real emergency.','Keep the coffee. I’m fast enough.'],
      ['There’s a sidewalk, you know!','Sorry! Rush hour up there too.','That’s where all the people are.']
    ],
    impact:[
      ['Are you all right? I barely saw you!','I’m okay! Hey, is everybody inside okay?','I’m good. Check your passengers first.'],
      ['My heart just stopped!','Sorry. Breathe with me for a second.','Deep breaths. That one was on me.'],
      ['Hey! You came out of nowhere!','Long story. Really sorry about that!','I owe you a new fender. And an apology.']
    ]
  };
  const streetCursor={roof:0,brush:0,impact:0};
  let nextDriver=-1,waiting=null;
  function clearCaptions(){
    waiting=dialog=null;nextDriver=-1;
    $('chatter').hidden=true
  }
  function showStreetLine(scene,index=0){
    dialog=scene;
    scene.index=index;
    scene.until=elapsed+captionDuration(scene.lines[index][1]);
    subtitles()
  }
  function carDialogue(type){
    if(!streetLines[type]||state!=='playing'||arc||watching||call||mapOpen||elapsed<nextDriver)return;
    const list=streetLines[type],entry=list[streetCursor[type]++%list.length];
    const item={priority:type==='impact'?6:type==='roof'?4:3,expires:elapsed+2.6,
      lines:[['Driver',entry[0]],['Hero',entry[heroIndex+1]]]};
    if(dialog){
      if(item.priority<=dialog.priority||item.priority<=(waiting?.priority||0))return;
      waiting=item
    }else showStreetLine(item);
    nextDriver=elapsed+6.3
  }
  function streetTick(){
    if(!route||arc||watching||call||mapOpen||state!=='playing')return;
    if(dialog&&elapsed>=dialog.until){
      if(dialog.index+1<dialog.lines.length)showStreetLine(dialog,dialog.index+1);
      else{
        dialog=null;
        if(waiting&&waiting.expires>=elapsed)showStreetLine(waiting);
        waiting=null
      }
    }
  }
  function subtitles(){
    const box=$('chatter');
    box.hidden=!dialog||state!=='playing'||!!arc||!!call||clean||mapOpen;
    if(box.hidden)return;
    const [role,text]=dialog.lines[dialog.index],speaker=role==='Hero'?label('Hero'):role;
    if($('talker').textContent!==speaker)$('talker').textContent=speaker;
    if($('remark').textContent!==text)$('remark').textContent=text
  }
}
