// Deterministic real-game frames. Use --film to render the picture and mix the voice and effects tracks.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events');
const movie=process.argv.includes('--film');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 let errors=[],passed=[],stats=[],video;
 const check=(ok,label)=>{if(!ok)errors.push(label);else passed.push(label)};
 try{
  const t=await b.newPage({viewport:{width:1280,height:720}});
  t.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  t.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
  await t.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)});
  await t.goto(pathToFileURL(path.resolve('Kestrel-Skyline.html')).href);
  await t.waitForFunction(()=>$('loadState').hidden||!$('reloadGame').hidden);
  if(!await t.locator('#loadState').isHidden())throw Error(await t.locator('#loadText').textContent());
  if(movie)video=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','fast','-threads','4','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-an','Kestrel-Skyline-Preview-Silent.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
  await t.evaluate(()=>{
    runner=0;chooseLight(2);setPreset(1);
    window.frameStep=(dir,dt=1/30)=>{
     held={};
     for(let k of dir.split(' '))if(k)held[k]=true;
     if(held.Corner&&!route.turns)held.KeyA=true;
     if(held.Orbit)route.orbitInput+=dt*.57;
     simulate(dt,false);
     displayFrame(dt,false,()=>{paint(cam,time,.29*clamp((relativeSpeed()-32)/42),dt);overlay()});
    }
    window.capture=()=>{
     const composite=window.composite??=document.createElement('canvas');
     if(composite.width!==1280){composite.width=1280;composite.height=720}
     const g=composite.getContext('2d');g.drawImage(canvas,0,0,1280,720);g.drawImage(fx,0,0,1280,720);
     return composite.toDataURL('image/jpeg',.945).split(',')[1]
    };
    window.summary=()=>[heroes.stats.clip,Math.round(route.x),Math.round(p.y),Math.round(route.z),Math.round(p.v),Math.round(p.vy),chain,route.releasePower.toFixed(2),!!route.zip,gl.getError()];
    camera(1);paint(cam,time,0,1/30);start();
  });
  async function scene(count,dirs,stills,include=true){
    let keys=Array.from({length:count},(_,i)=>[dirs(i),stills[i]]);
    for(let j=0;j<count;j+=10){
     const section=await t.evaluate(({part,movie})=>part.map(([input,name])=>{
       if(input.startsWith('!')){askZip();input=input.slice(1)}
       if(movie){
         frameStep(input,1/60);let first=capture();
         frameStep(input,1/60);return [summary(),capture(),first]
       }
       frameStep(input);
       return [summary(),name?capture():null]
     }),{part:keys.slice(j,j+10),movie:movie&&include});
     for(let i=0;i<section.length;i++){
       let [s,str]=section[i],name=stills[j+i];
       if(s.at(-1))errors.push(s);
       if(s[0]!==stats.at(-1)?.[1]||name)stats.push([j+i,...s]);
       if(str){
         const file=Buffer.from(str,'base64');
         if(name)fs.writeFileSync('skyline/checks/'+name+'.jpg',file);
         if(movie&&include){
          if(!video.stdin.write(Buffer.from(section[i][2],'base64')))await once(video.stdin,'drain');
          if(!video.stdin.write(file))await once(video.stdin,'drain')
         }
       }
     }
    }
  }
  await scene(411,i=>i<361?'KeyE':i<383?'':'Orbit',{18:'leap',48:'plunge',78:'cast0',79:'cast1',80:'cast2',81:'cast3',89:'first-line',119:'arc',128:'pump',144:'release',188:'upswing',229:'high-point',234:'twist',295:'climb',338:'coast',397:'bank'});
  console.log('path',stats.map(a=>a.slice(0,8).join(' ')).join('\n'));
  check(stats.some(x=>x[1]==='Leap'),'tower launch');
  check(stats.some(x=>x[1]==='Swing.L')&&stats.some(x=>x[1]==='Swing.R'),'both hands');
  check(stats.some(x=>x[1]==='Release'&&+x[8]>.55),'release with acrobatics');
  await t.evaluate(()=>{
    home();streetStart();doDrop(0,103);assist=true;ground=false;
    p.y=55;p.clearance=54;p.v=route.dz=49;camera(1)
  });
  await scene(86,i=>i>=3?'KeyE Corner':'KeyE',{17:'turn-in',29:'corner',45:'avenue'});
  console.log('turn',await t.evaluate(()=>[route.turns,route.cornerExit,route.theta]));
  check(await t.evaluate(()=>route.turns===1&&route.cornerExit>=0),'assisted avenue turn');
  await t.evaluate(()=>{home();selectHero(1);start()});
  await scene(117,i=>i<16?'':i<55?'KeyQ':i<92?'KeyG':'KeyE',{43:'fast-dive',77:'sun-wings',113:'prism-catch'});
  check(stats.some(x=>x[1]==='Glide'),'manual glide');
  const zipStart=await t.evaluate(()=>{
    window.startZipTest=()=>{
      home();camera(1);start();
      for(let j=0;j<300;j++){
       frameStep('KeyE');
       if(j<42||route.wings>0)continue;
       let z=findZip(route);
       if(z&&z.duration>.63&&z.duration<1.45&&Math.abs(z.dx)<z.dz*.9)return [z.dx,z.dy,z.dz,z.duration];
      }
    };
    return startZipTest()
  });
  console.log('aerial target',zipStart);
  if(zipStart){
    await scene(Math.ceil(zipStart[3]*30)+42,i=>!i?'!':'',{12:'zip',[Math.round(zipStart[3]*30)+29]:'perch'});
    const arrival=await t.evaluate(()=>[route.perched,ground,p.y,route.x,route.z,heroes.stats.clip]);
    console.log('arrival',arrival);
    check(arrival[0]&&arrival[1]&&arrival[5]==='Perch','roof edge perch');
    await t.evaluate(()=>jump());
    await scene(68,i=>i>26?'KeyE':'',{18:'rooftop-leap',63:'flyby'});
    check(await t.evaluate(()=>!ground&&route.launch>-1),'perch launch');
    await t.evaluate(()=>{startZipTest();askZip()});
    await scene(Math.ceil(zipStart[3]*30)+21,i=>i<12?'':'Space',{[Math.round(zipStart[3]*30)+10]:'catapult'},false);
    check(await t.evaluate(()=>!ground&&route.launch>-1&&p.vy>0),'point launch');
  }else errors.push('No aerial zip');
  const alt=await t.evaluate(()=>{
    const counts={found:0,landed:0,failed:[]};
    for(let i=0;i<10;i++)for(let a of [0,Math.PI/2,Math.PI]){
     streetStart();doDrop(0,76+i*48);
     p.y=65;route.theta=a;ground=false;time=1;held={};let zip=findZip(route);
     if(!zip)continue;
     counts.found++;askZip();for(let k=0;k<Math.ceil(zip.duration*120)+78;k++)simulate(tick,false);
     if(ground&&route.perched&&Math.abs(p.y-zip.surface.h-1)<.1)counts.landed++;else counts.failed.push([i,a,p.y,zip.surface.h])
    }
    return counts
  });
  console.log('zip trials',alt);check(alt.found>8&&alt.landed===alt.found,'roof trials');
  let result={errors,passed,stats,alt};
  fs.writeFileSync('skyline/checks/action.json',JSON.stringify(result,null,2));console.log(passed,errors.slice(0,4));
  if(errors.length)process.exitCode=1;
 }finally{
  if(video){video.stdin.end();let [code]=await once(video,'exit');if(code)throw Error('encoder '+code)}
  await b.close()
 }
 if(movie&&!errors.length)require('./finish.cjs');
})().catch(e=>{console.error(e);process.exitCode=1})
