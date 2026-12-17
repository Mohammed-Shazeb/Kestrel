// Patches target the offline source edition, leaving that edition reproducible.
module.exports=(swap,section,read)=>{
 section('const tail=[[],[]],data=new Float32Array(2*30*6*4);','function relativeSpeed()',`
 let owner=-1;
 function reset(){airAt=-9;pressure=0}
 function draw(camera){
   if(!windMode||prefs.reducedFX||ground||state!=='playing'||inArena()||p.prep>0){reset();return}
   if(owner!==runner){reset();owner=runner}
   windGrit(positioned(camera),relativeSpeed())
 }
 return {reset,draw}
})();
`);
 // A blocked swing needs time for the hand to recover before an assisted recast.
 swap('cool=allowWings?.115:.059;rope=null',`cool=allowWings?.115:Math.max(.205-age,.078+.121*sweepEase(p.clearance,9,31));rope=null`);
 swap('for(const hand of (zip?heroes.tips:[heroes.stats.hand])){',`for(const hand of [zip?heroes.tips[zip.dx>=0?0:1]:heroes.stats.hand]){`);

 // Accelerate the reaching hand first. The rest of the body keeps blending from the previous pose.
 swap("rope?.167-.038*pace","rope?.147-.034*pace");
 swap("closeHand(nodes,hand,ease(age/.086));",`
     const flick=ease(age/.046)*(1-ease((age-.062)/.067));
     const grip=ease((age-.062)/.085);
     pose('Hand'+suffix(hand),-.12*flick,hand*(.058+.19*flick),hand*(.09+.58*flick));
     for(const digit of ['Middle','Ring'])for(let joint=1;joint<=3;joint++)
       pose(digit+joint+suffix(hand),0,0,-hand*(joint===2?1.28:.9),flick);
     closeHand(nodes,hand,grip);`);
 swap('for(let j=0;j<52;j++){nodes[j].q.slerp(display[j],retain);display[j].copy(nodes[j].q)}',`
   for(let j=0;j<52;j++){
     let preserve=retain;
     if(motion==='Swing'&&retain>0){
       const branch=mirror?'.L':'.R';
       if(j===ids['UpperArm'+branch]||j===ids['Forearm'+branch]||j===ids['Hand'+branch]||j===ids['Clavicle'+branch]){
         const span=.076-.019*pace;
         const last=ease((blend-dt)/span);
         preserve=last>=1?0:clamp((1-ease(blend/span))/(1-last));
       }
     }
     nodes[j].q.slerp(display[j],preserve);display[j].copy(nodes[j].q)
   }`);
 swap('tips[j].set(showWing>.03?-sign*.07:sign*.078,-.016,0)',`const hold=rope&&j===+mirror?ease((rope.age-.062)/.087):1;
     tips[j].set(showWing>.03?-sign*.07:sign*(.023+.049*hold),-.013-.008*(1-hold),0)`);
 // One continuous variable-radius filament. Retain the animated-palm visibility test before this block.
 section(' const impulse=clearance>.999?Math.exp(-age*13)', ' upload(a,p.x,p.y,p.z,false)',read('line.js')+'\n');
 // Remove the dark expanded silhouette pass from the thin filament only.
 swap('for(let r of (shadow?[-1,theme?.0019:.0045,0]:[theme?.0019:.0045,0]))','for(let r of (shadow?[-1,theme?.0019:.0045,0]:[0]))');
 swap('const take=route?(chain%3):0,coil=take===1?1:take===0?.45:.16;',`
     const take=route?(chain%3):0,coil=take===1?1:take===0?.63:.34;
     const bottom=1-ease(abs(ahead)/.67),drive=bottom*pull*(1-snap);
     const lagKnee=ease((age-.083)/.265)*(1-snap);`);
 swap('const tuck=pull*(1-snap),hang=.043*sin(age*6.3);','const tuck=clamp(.34*pull*(1-snap)+.59*lagKnee+.22*drive),hang=.048*sin(age*6.3);');
 swap('const lead=.65+1.22*pull+.12*load-.4*snap;', 'const lead=.64+1.19*pull+.12*load+.19*drive-.59*snap;');
 swap('const back=.49+.57*fall+1.35*tuck*coil-.21*snap;', 'const back=.48+.55*fall+1.33*tuck*coil-.26*snap+.12*drive;');
 swap('const front=1.28+1.04*pull-1.67*snap;', 'const front=1.24+1.05*pull-1.84*snap+.10*drive;');
 swap('arm(-hand,-.23-.52*pump,-.93+.31*tuck+.29*snap,.32+.59*pump,.26);',`arm(-hand,-.28-.54*pump+.16*drive,-.96+.29*tuck+.39*snap,.28+.66*pump,.21+.13*drive);`);
 swap('secondGrip=ease((age-.13)/.239)*(1-ease((age-.68)/.33))*(1-snap)*(take===2?.03:1);',`secondGrip=ease((age-.158)/.205)*(1-ease((age-.52)/.285))*(1-snap)*(take===1?1:take===0?.32:0);`);
 swap('const spin=clamp((u-.071)/.852);','const spin=clamp((u-.055)/.864);');
 swap('(.83*ease(spin)+.17*spin)','(.72*ease(spin)+.28*spin*spin*spin*(spin*(6*spin-15)+10))');
 swap('1.47+.61*fold-.38*open,1.24+1.16*fold-1.07*kick+.42*open','1.42+.72*fold-.61*open,1.27+1.11*fold-1.25*kick+.29*open');
 swap('.03+1.93*lag-.22*open,.42+1.96*lag+.21*open','.02+1.96*lag-.34*open,.39+1.98*lag+.12*open');
 // Load the swing through the nadir. Shift augments tangential drive, while Space shortens the line under tension.
 swap('const pump=(3.4+16*(1-sweepEase(v,13,pace)))*live*taut*dt;',`
 const bottomPower=(1-sweepEase(abs(ahead)/Math.max(d,1),.05,.59))*sweepEase(b.age,.11,.34);
 const drive=(p.boosting?6.4:2.4)*bottomPower*(1-sweepEase(v,64,86));
 const pump=(3.4+16*(1-sweepEase(v,13,pace))+drive)*live*taut*dt;`);
 swap('const reel=(up?14.8:2.05+3.35*Number(p.boosting))','const reel=(up?14.8+3.8*bottomPower:2.05+3.35*Number(p.boosting))');
 swap('const sweep=use*clamp(((manual?.95:.63)','const sweep=use*clamp(((manual?.99:.63)');
 swap('const gain=grade*(manual?(4+.112*Math.min(speed,65))','const gain=grade*(manual?(4.45+.125*Math.min(speed,65))');
 // At speed a rooftop setback can block the line during the descent,
 // even when the cast itself has a clear path to the upper facade.
 swap('clamp(19+v*.54,25,58)', 'clamp(18+v*.78,25,72)');
 swap('score+=arcCost(r,b,x,y,z,v);', `
    if (assist && p.clearance > 26 && v > 32 && !ground) {
      const travel = Math.min(ahead + 12, v * 1.38);
      const seconds = travel / v;
      const low = Math.max(3, p.y + Math.min(0, p.vy) * seconds - 10 * seconds * seconds);
      const px = r.x + travel * X, pz = r.z + travel * Z;
      if (flightRay(r.near,px,low,pz,x-px,y-low,z-pz,0,0,b) < .9998 ||
          flightHit(b,px,low,pz,x-px,y-low,z-pz) < .9998) return;
    }
    score+=arcCost(r,b,x,y,z,v);`);
 // Give the heel drive and kick-out time to read at full traversal speed.
 // Keep the original short rotation when only that much airspace is clear.
 swap('r.releaseSpin=abs(p.steer)>.53?2:manual&&late>.65?0:(r.flips||0)%3;', `
 const variation = (r.flips || 0) % 4;
 r.releaseSpin = abs(p.steer) > .53 ? 2 : manual && late > .65 ? 3 : variation;`);
 swap('if(kind===0)s0.set(1,side*.09,side*.15);', `
       if(kind===3)s0.set(-1,side*.09,side*.15);
       else if(kind===0)s0.set(1,side*.09,side*.15);`);
 section('   const duration=clamp(.86-speed*.00265+', ' if(assist&&grade>.23)', `
   const projectedSpeed = (speed + gain) * cos(angle + sweep);
   const scale = clamp(projectedSpeed / Math.max(1, across), .5, 1.2);
   const extended = .84 + .18 * grade + .12 * late;
   const compact = clamp(.86 - speed * .00265 + .055 * late,.62,.87);
   const clearDuration = duration => {
     const steps = Math.ceil(duration * 10);
     let x = r.x, y = p.y, z = r.z;
     for (let i = 1; i <= steps; i++) {
       const t = duration * i / steps;
       const X = r.x + r.dx * t * scale, Z = r.z + r.dz * t * scale;
       const Y = p.y + up * t - 13 * t * t;
       if (Y < 2.5 || flightRay(r.near,x,y,z,X-x,Y-y,Z-z,.89,1.22) < 1) return false;
       x = X; y = Y; z = Z;
     }
     return true;
   };
   if (clearDuration(extended)) r.flipDuration = extended;
   else if (clearDuration(compact)) r.flipDuration = compact;
   if (r.flipDuration) r.flips++;
 }
`);
 section('function flightCamera(dt){','function avoidCamera(a,dt){',read('follow.js')+'\n');
 // Only shorten or lift the boom when a real obstruction interrupts it.
 swap('const requested=clamp(1-sweepEase(safe,1.15,4.18));',
      'const requested=1-sweepEase(safe,1.15,Math.min(length,4.18));');
 swap('a.pitch=tilt-.029;', 'a.pitch+=tilt-pitch;');
};
