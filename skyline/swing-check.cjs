// Replay the same input against both rigs. Sample real gameplay, never the trailer path.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function check(){
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.addInitScript(() => {
      const frame = requestAnimationFrame;
      window.requestAnimationFrame = fn => fn.name === 'loop' ? 0 : frame(fn);
    });
    const file = process.argv[2] || 'Kestrel-Skyline.html';
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.waitForFunction(() => $('loadState').hidden);
    const result = await page.evaluate(async () => {
      setPreset(1);
      await heroes.ensure(1);
      const grid = document.createElement('canvas');
      grid.width = 5*352;
      grid.height = 6*198;
      const g = grid.getContext('2d');
      const report = [];
      for(const id of [0,1]){
        home();
        chooseLight(id ? 1 : 2);
        selectHero(id);
        camera(1);
        start();
        assist = true;
        held = {KeyE:true};
        let oldRope,oldFlip=-1,frame=0,previous=null,previousRate=null;
        const trace = [],flips = [],gaps = [];
        let maxAccel=0,under=0,peak;
        const accelerations = [];
        for(let i=0;i<720;i++){
          simulate(1/60,false);
          displayFrame(1/60,false,()=>{
            const view=positioned(cam);
            if(previous){
              const dyaw=view.yaw-previous.yaw;
              const rate = [Math.atan2(sin(dyaw),cos(dyaw)),view.pitch-previous.pitch,view.roll-previous.roll,view.f-previous.f].map(v=>v*60);
              if(previousRate && i>22){
                const accel=Math.hypot(...rate.map((v,j)=>v-previousRate[j]))*60;
                accelerations.push(accel);
                if(accel>maxAccel){
                  peak={i,rate,eye:[cam.yaw,cam.pitch,cam.roll,cam.f],lift:route.arm?.lift,feet:p.clearance};
                  maxAccel=accel;
                }
              }
              previousRate=rate;
            }
            previous = view;
            if(rope!==oldRope){
              if(rope) trace.push([i,'cast',...['ax','az','y'].map(key=>Math.round(rope[key])),Math.round(p.y)]);
              else if(oldRope)trace.push([i,'release',Math.round(100*oldRope.age),Math.round(p.vy),Math.round(route.flipDuration*100)]);
              oldRope=rope;
            }
            if(route.flipDuration && route.releasedAt!==oldFlip){
              flips.push([i,route.releaseSpin,route.flipDuration]);
              oldFlip=route.releasedAt;
            }
            if(Math.hypot(cam.x,cam.y-p.y,cam.z-p.z)<1)under++;
            if([0,36,92,163,196,222,238,250,260,270,280,294,345,397,428].includes(i)){
              paint(cam,time,0,1/60);
              g.drawImage(canvas,(frame%5)*352,(Math.floor(frame/5)+3*id)*198,352,198);
              frame++;
            }else heroes.draw(cam,1/60);
            if(heroes.stats.flip>=0)gaps.push([i,heroes.stats.flip,cam.dist,cam.yaw]);
          });
        }
        accelerations.sort((a,b)=>a-b);
        report.push({id,trace,flips,under,maxAccel,peak,p95:accelerations[Math.floor(accelerations.length*.95)],meters:route.distance,gl:gl.getError(),flipFrames:gaps.length,
          closestFlip:Math.min(...gaps.map(v=>v[2])),orbit:Math.max(...gaps.map(v=>abs(v[3])))});
      }
      return {report,grid:grid.toDataURL('image/jpeg',.93).split(',')[1]};
    });
    fs.writeFileSync('skyline/checks/swing-preview.jpg',Buffer.from(result.grid,'base64'));
    assert.deepEqual(errors,[]);
    for (const r of result.report){
      console.log(JSON.stringify(r));
      assert.equal(r.gl,0);
      assert.equal(r.under,0);
      assert(r.maxAccel < 25 && r.p95 < 7, 'abrupt camera movement on opening run');
      assert(r.closestFlip > 4.8 && r.orbit > .4, 'check original follow distance and shoulder sweep');
      assert(r.flips.length>=2 && r.flipFrames>100);
      assert(r.flips.slice(0,2).every(([,kind,d])=>d>.9 && d<1.2), 'unexpected flip timing');
      assert.notEqual(r.flips[0][1], r.flips[1][1], 'repeated opening trick');
      assert(r.trace.filter(([i,event])=>i<=r.flips[1][0] && event==='cast').length===2,
        'unexpected extra cast in first two swings');
    }
  }finally{
    await browser.close();
  }
}
check().catch(error=>{ console.error(error); process.exitCode=1 });
