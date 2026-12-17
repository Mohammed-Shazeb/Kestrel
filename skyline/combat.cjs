// Arena only. Resolve attacks against the skinned hands and feet, in the same
// local coordinates as the contact solver. No changes to free flight.
module.exports=(swap,section,read)=>{
 swap("choice==='jab'||choice==='hurt'?.083:arena?.134:", "choice==='jab'?.059:choice==='hurt'?.045:arena?.108:");
 swap("const impact=strike?Math.pow(sin(PI*clamp((u-.11)/.59)),1.5):0,wind=strike?sin(PI*clamp(u/.2)):0;",`
     const upper=strike&&man.kind===2, counter=kick&&man.riposte;
     const wind=strike?sin(PI*clamp(u/.295)):0;
     const follow=strike?ease((u-.405)/.18)*(1-ease((u-.58)/.42)):0;
     const impact=strike?ease((u-.14)/.25)*(1-ease((u-.43)/(kick?.355:.255))):0;
     const charge=man.act==='pulse'?sin(PI*clamp(u/.35)):0;
     const bob=.017*sin(arc.clock*5.6);
     const open=motion==='Run'?0:man.act==='idle'?1:0;
     const shift=.093*wind+.07*charge+.061*open-bob*open;
     scratchHip.y-=shift;
     if(open){
        leg(-1,.38,.424,.24,.035);
        leg(1,.095,.43,.21,.19);
        rotate('Hips',0,.21);
     }
     if(strike||charge){
       const low=(upper?.091:.019)*wind+.077*charge;
       scratchHip.y-=low;
       const launch=upper?.082*impact:0;
       scratchHip.y+=launch;
       const drive=(kick?.044:.098)*impact+.045*follow;
       scratchHip.z+=drive-.05*wind;
       leg(-1,.19+.29*wind+.23*charge-.13*impact,.32+.44*wind+.51*charge,.15,.11);
       leg(1,.28+.32*wind+.23*charge+.21*impact,.24+.37*wind+.51*charge+.18*impact,.21,.12);
       rotate('Chest',.18*wind+.17*charge-.22*launch*10,-side*.23*follow,side*.113*wind);
       rotate('Head',-.09*wind,.18*side*follow);
     }`);
 swap("if(!man.riposte){let v=clamp((u-.44)/.56);facing+=PI*2*v*v*(3-2*v)}",`
       const chamber=ease(u/.24)*(1-ease((u-.235)/.145));
       const recoil=ease((u-.48)/.24)*(1-ease((u-.71)/.29));
       const turnKick=!counter&&!man.airAttack;
       pose('Thigh.L',-1.21,0,.42,chamber+.72*recoil);
       pose('Shin.L',1.96,0,0,chamber+.82*recoil);
       pose('Thigh.R',-.36,0,-.27,impact);
       pose('Shin.R',1.27,0,0,impact);
       scratchHip.y+=.067*impact+.092*Number(counter)*impact;
       rotate('Chest',-.17*impact,.36*follow);
       if(turnKick)facing+=PI*2*ease((u-.43)/.57);
       else rotate('Hips',-.18*impact,.29*impact,.12*impact);
       if(man.airAttack){pose('Thigh.R',-1.3,0,-.34,impact);pose('Shin.R',2.16,0,0,impact)}`);
 swap("if(hit>0){pose('UpperArm'+s,0,-sign*1.58,sign*(man.kind===2?.49:.04),hit);pose('Forearm'+s,0,-sign*.085,0,hit)}",`
       if(strike&&sign===side&&!kick){
          pose('Clavicle'+s,0,-sign*.26,sign*.08,impact);
          pose('UpperArm'+s,0,-sign*(upper?1.18:1.58),sign*(upper?-.18:.04),hit);
          pose('Forearm'+s,0,-sign*(upper?.97:.108),sign*(upper?.79:0),hit);
          pose('Hand'+s,0,0,0,hit);
       }
       if(upper&&sign===side){
          pose('Forearm'+s,0,-sign*1.53,sign*.39,wind);
          pose('UpperArm'+s,0,-sign*1.41,sign*.91,follow*.85)
       }
       if(dodge){
         pose('UpperArm'+s,0,-sign*1.43,sign*-.65,dodge);
         pose('Forearm'+s,0,-sign*1.82,sign*1.37,dodge)
       }
       if(charge)pose('Forearm'+s,0,-sign*2.16,sign*.21,charge);`);
 swap("   nodes[0].q.setFromEuler(euler.set(0,facing,tilt,'YXZ'));",`
     if(battling&&man.act==='roll'){
       const u=clamp(man.age/man.dur),curl=sin(PI*u);
       rotate('Hips',.32*curl,0,.36*curl);
       rotate('Chest',.55*curl,-.28*curl,0);
       rotate('Head',.22*curl);
       scratchHip.y-=.086*curl;
       for(const sign of [-1,1]){
         pose('Thigh'+suffix(sign),-1.38-.3*sign,0,.31*sign,curl);
         pose('Shin'+suffix(sign),1.83,0,0,curl)
       }
     }
   nodes[0].q.setFromEuler(euler.set(0,facing,tilt,'YXZ'));
   if(battling&&man.act==='jab'&&man.target){
      const v=clamp(man.age/man.dur),kick=man.kind===3,upper=man.kind===2;
      const reach=ease((v-.18)/.2)*(1-ease((v-.43)/.15));
      const e=man.target,dx=e.x-man.x,dz=e.z-man.z,d=Math.hypot(dx,dz);
      if(reach>.003&&d>.3&&d<1.98){
         const height=(e.boss?1.22:e.big?1.13:1)*(upper?1.51:kick?1.39:1.36)+(e.lift||0);
         const s=man.kind===1||kick?'.L':'.R';
         const offset=Math.min(.29,d*.32);
         out.set(dx*(1-offset/d),height+(upper?(v-.394)*3:0),dz*(1-offset/d));
         fk(m);
         aim(m,(kick?'Thigh':'UpperArm')+s,(kick?'Foot':'Hand')+s,out,reach);
      }
   }`);
 swap('   showWing=wing;',`
   // Use the final transformed joint as the emitter, including blend and strike IK.
   if(battling&&man.act==='jab'&&!prefs.reducedFX){
     const v=man.age/man.dur;
     if(v>.16&&v<.63){
       const limb=man.kind===3?'Foot.L':man.kind===1?'Hand.L':'Hand.R';
       s0.setFromMatrixPosition(nodes[ids[limb]].world);
       const trace=man.trail??=[];
       if(trace[0]?.t!==arc.clock)trace.unshift({p:[man.x+s0.x,s0.y,man.z+s0.z],t:arc.clock});
       if(trace.length>20)trace.pop()
     }
   }
   showWing=wing;`);
 swap("m.act='jab';m.target=n;m.age=0;", "m.act='jab';m.trail=[];m.target=n;m.age=0;");
 // Directional retargeting when a committed stick direction indicates a second opponent.
 swap("let a=arc,n=nearest(m);if(!n||m.stun>0)return;",`let a=arc,n=nearest(m);if(!n||m.stun>0)return;
 if(m.act==='idle'&&(a.queue>0||held.KeyJ||held.Mouse)){
   const [ix,iz]=movement();
   let best=Infinity;
   for(const e of a.enemies)if(e.hp>0){
     const d=gap(m,e),alignment=((e.x-m.x)*ix+(e.z-m.z)*iz)/Math.max(.01,d);
     const cost=d-1.22*alignment+(d>2.6?.88:0);
     if(cost<best){best=cost;n=e}
   }
 }`);
 swap("if(key==='pulse'&&a.fuel<60)announce", "else if(key==='pulse'&&a.fuel<60)announce");
 swap("a.hitstop=prefs.reducedMotion?0:!m.hp?.066:k>=4?.044:.02;",`
 a.hitstop=prefs.reducedMotion?0:!m.hp?.074:from.riposte?.062:k>=4?.047:armored?.016:.026;
 m.recoilSide=(from.kind%2?1:-1);
 m.recoilForce=clamp(k*.145+(breakGuard?.37:0),.19,1);
 if(!isHero&&!armored&&from.act==='jab')a.punchSide=m.recoilSide;`);
 swap(" let combat=m.act==='jab',dodge=",` const flinch=(m.recoilForce||0)*hurt,turnFlinch=flinch*(m.recoilSide||1);
 lean-=.11*flinch;
 let combat=m.act==='jab',dodge=`);
 swap("let body=basis(lean,slip*.76-hurt*.34+handSide*", "let body=basis(lean,slip*.76-hurt*.13+turnFlinch*.26+handSide*");
 swap("skull=basis(.036+lean*.71,0,.038*sin(2*time))","skull=basis(.036+lean*.71-.19*flinch,turnFlinch*.34,.038*sin(2*time)+turnFlinch*.49)");
 // Keep combat framing stable even when the last foe goes down.
 swap("let oneOnOne=a.enemies.filter(e=>e.hp>0).length===1;",`const liveFoes=a.enemies.filter(e=>e.hp>0);
 let oneOnOne=liveFoes.length===1||(a.phase==='clear'&&!!a.lastFoe);
 if(!scene&&!liveFoes.length&&a.lastFoe)f=a.lastFoe;`);
 swap("m.hp=Math.max(0,m.hp-dmg);", "m.hp=Math.max(0,m.hp-dmg);if(!isHero&&!m.hp)a.lastFoe=m;");
 swap(" if(!scene)zoom-=a.push+(tight?.32*beat:0);",`
 const closeUp=!scene&&oneOnOne&&!prefs.reducedMotion;
 const impulse=closeUp?Math.min(1,a.push*4.3):0;
 if(!scene&&!prefs.reducedMotion)zoom-=a.push*.62+(tight?.26*beat:0);
 if(closeUp){
    const around=sin(a.clock*.68)*.082;
    yaw+=around+(a.punchSide||0)*impulse*.081;
    zoom+=.17*clamp(Math.max(m.lift||0,f.lift||0));
 }`);
 swap("let pitch=focus?-.038:wide?.076:tight?.178-.124*beat:.275;",`
 if(!scene&&liveFoes.length>1){
    // Bound the group rather than jumping to whichever enemy is furthest.
    const team=[m,...liveFoes],xs=team.map(e=>e.x),zs=team.map(e=>e.z);
    x=mix(x,(Math.min(...xs)+Math.max(...xs))*.5,.81);
    z=mix(z,(Math.min(...zs)+Math.max(...zs))*.5,.81);
 }
 let pitch=focus?-.038:wide?.076:tight?.17-(closeUp?.097*beat+.024*impulse:0):.275;`);
 swap("cam.f=mix(cam.f,focus?1.12:.93,t);","cam.f=mix(cam.f,focus?1.12:.93+.024*impulse,t);");
 swap(" if(!trace?.length)continue;", " if(prefs.reducedFX||!trace?.length)continue;");
 swap("let v=(a.clock-fx.t)/.278;if(v>=1)return;",`let v=(a.clock-fx.t)/.252;if(v>=1||prefs.reducedFX)return;`);
 swap("y:from.kind===2?1.69:1.37,dir:", "y:(m.lift||0)+(m.boss?1.22:m.big?1.13:1)*(from.kind===2?1.51:1.36),dir:");
 swap("for(let j=0;j<14;j++){\n let t=j*.4488",`if(fx.strong){
   g.save();g.rotate(-fx.dir);g.scale(1,.57);
   g.globalAlpha=.73*(1-v)**3;g.strokeStyle=fx.color;
   g.lineWidth=(1-v)*scale*3.7;
   g.beginPath();g.arc(0,0,r*(.33+1.52*(1-(1-v)**3)),0,2*PI);g.stroke();g.restore();
 }
 for(let j=0;j<14;j++){
 let t=j*.4488`);
};
