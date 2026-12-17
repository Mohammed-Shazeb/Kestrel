module.exports=(swap,section,read)=>{
 section('<div id="sName">Last Signal','<div id="help">',`<div class="actions" role="group" aria-label="Game mode">
 <button id="play"><span id="normalLabel">Normal</span><small id="normalHint">Free flight</small></button>
 <button id="storyStart"><span id="sTitle">Story mode</span><small id="sName">Last Signal</small></button>
 </div>
 <div id="chapter"><button id="campaign">Challenges</button><span id="badge">0 / 4</span><button id="reels" hidden>Chapters</button></div></div>
 `);
 swap("$('play').textContent=state==='paused'?'Resume':'Free Flight  ↗';",`
 $('normalLabel').textContent=state==='paused'?'Resume':'Normal';
 $('normalHint').textContent=state==='paused'&&call?'Challenge':'Free flight';`);
 swap("$('play').textContent='Loading…';","$('normalLabel').textContent='Loading…';");
 swap("'Last signal   /   '+(record.done?'Complete':number(record.ch)+'   '+chapters[record.ch].title)", "record.done?'Last Signal':number(record.ch)+'  /  '+chapters[record.ch].title");
 swap("$('street').onclick=streetStart;",'');
 swap("$('squareStart').onclick=()=>{","function squareStart(){");
 section('<input hidden id="artFile"','</div>','');
 section('function packMarkup(){', "$('normalLabel').textContent='Loading…';",'');
 swap("meter.auto=localStorage.kestrelAuto==='1';",'');
 section("     if(m.auto&&state==='playing'){","     m.peak=m.elapsed=m.frames=0",'');
 section('function markQuality(){','const tick=1/120','');
 swap('if(meter.auto)return;','');
 swap('if(!init){meter.auto=false;meter.load=meter.fast=meter.slow=0}','');
 swap('markQuality();','');
 swap('slow:0,fast:0,hold:0,load:0,auto:false','load:0');
 swap('</head>','<style>'+read('menu.css')+'</style></head>');
};
