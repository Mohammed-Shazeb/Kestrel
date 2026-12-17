module.exports=(replace,after,at)=>{
 const line=(n,from,to)=>{let l=at(n);if(!l.includes(from))throw Error(n+' missing '+from);replace(n,n,l.replace(from,to))};
 replace(3239,3239,"function label(n){return n==='Hero'?(runner?'Prism':'Relay'):n==='Partner'?(runner?'Relay':'Prism'):n}");
 after(3258,'syncPlayer();');
 after(3324,`
 if(key==='leap'){
  const m=a.hero;
  if(m.act!=='idle'||m.lift>.01||m.stun>0)return;
  m.up=5.52;m.lift=.005;m.jump=true;return
 }`);
 replace(3333,3335,`
 a.fuel-=60;m.act='pulse';m.age=0;m.dur=.68;m.inv=.71;m.pulseHit=false;
 a.queue=0;announce('Pulse break');
 `);
 line(3368,'!m.hp?.094:k>=4?.059:.025','prefs.reducedMotion?0:!m.hp?.066:k>=4?.044:.02');
 after(3388,"if(!m.lift&&m.jump)m.jump=false;");
 replace(3407,3407,"if(x||z)walk(m,x,z,dt,runner?3.9816:4.2);");
 after(3412,"m.airAttack=!!m.jump;if(m.airAttack){m.kind=3;m.dur=.52;m.up=Math.min(1,m.up)}");
 replace(3417,3421,`
   let e=m.target;if(!e.hp)return;let d=gap(m,e),u=m.age/m.dur;
   if(u<.32)turnTo(m,e,clamp(dt*13));
   if(u<.39&&d>.89){
     const step=Math.min(d-.89,dt*(m.riposte?23:m.airAttack?17:11.5)*(.79+.51*sin(PI*u/.39)));
     m.x+=sin(m.face)*step;m.z+=cos(m.face)*step;
   }
   if(u>.394&&!m.contact){m.contact=true;
   if(arcReach(m,e,m.kind===3?1.58:1.26,.18)){
     hurt(e,m.riposte?36:m.airAttack?26:[12,13,15,23][m.kind],m,m.kind===3?5:1.5,m.riposte||m.airAttack);
     if(m.kind===3)for(let b of a.enemies)if(b!==e&&b.hp>0&&arcReach(m,b,1.65,-1))hurt(b,14,m,3)}
 `);
 after(3424,`
 // All combat decks reserve this interior for movement. Rails, lights and
 // ventilation housings begin outside it. Test both endpoints of a strike.
 function arcReach(m,n,reach,dot){
   if(Math.max(abs(m.x),abs(n.x))>5.18||Math.max(abs(m.z),abs(n.z))>2.75||Math.abs((n.lift||0)-(m.lift||0))>1.14)return false;
   const d=gap(m,n);
   return d<=reach&&((n.x-m.x)*sin(m.face)+(n.z-m.z)*cos(m.face)>=dot*d-.01);
 }`);
 replace(3428,3428,`
   if(m.age<m.dur*.42&&m.skill!==2)turnTo(m,h,Math.min(dt*2.8,1));
   if(m.skill===1&&m.age>m.dur-.22&&d>.96){
     const pace=Math.min(d-.96,dt*27);
     m.x+=sin(m.face)*pace;m.z+=cos(m.face)*pace;
   }
 `);
 replace(3431,3435,`
   let range=m.skill===2?3.85:m.skill===1?1.64:1.63;
   if(arcReach(m,h,range,m.skill===2?-1:.16)&&!(m.skill===2&&h.lift>.55))hurt(h,m.boss?17+a.wave*2:m.big?16:12,m,4);
   if(m.skill===2){a.rumble=.21;blast(m,'#ff5444',24)}
 `);
 replace(3475,3475," if(a.phaseTime>=captionDuration(a.lines[a.line][1]))nextLine();return}");
 after(3495,`
 if(a.hero.act==='pulse'&&!a.hero.pulseHit&&a.hero.age>=.235){
   const m=a.hero;m.pulseHit=true;a.rumble=.19;a.flash=.13;
   for(const enemy of a.enemies)if(enemy.hp>0&&arcReach(m,enemy,4.55,-1))hurt(enemy,39,m,5,true);
   blast(m,'#8bffff',24)
 }`);
 line(3542,'shake=a.rumble*.077','shake=prefs.reducedMotion?0:a.rumble*.048');
 after(3547,`
 if(prefs.reducedMotion)cam.roll=0;
 // Keep close-up dialogue cameras in front of the crown machinery.
 if(cam.z>c.z+3.12){
    cam.z=c.z+3.12;
    const nx=x-cam.x,nz=z+c.z-cam.z;
    cam.yaw=Math.atan2(nx,nz);cam.f=Math.min(.95,cam.f)
 }`);
 replace(3549,3558,`function arcFrame(dt,real){
   let a=arc;if(a.paused||a.phase==='dead')return;
   const stopped=a.hitstop>0,slow=a.slow>0;
   simulate(dt,true);
   if(!arc)return;
   adaptiveTick(real);
   displayFrame(dt,true,()=>{
    paint(cam,time,driving()&&!prefs.reducedFX?.23:0,stopped?0:slow?dt*.38:dt);
    arcFX();arcUI();
    if(driving())slipstream()
   })
 }`);
 line(3675,"theme===2&&!driving()","theme===2&&!driving()&&!prefs.reducedFX");
 line(3697,'1.23:2.12','1.23:1.63');
 line(3711,'m.age*16','Math.min(4.55,m.age*18)');
 line(3720,'a.flash*.72','a.flash*(prefs.reducedFX?.095:.47)');
 replace(3736,3736,at(3736).replace(' M toggles sound.','').replace('Press L at full charge to break guards.','Space leaps. J in the air kicks. Use L within 4.5 m at full charge.').replace("btn('retry','Restart checkpoint')","btn('retry','Restart checkpoint')+btn('settings','Settings')"));
 line(3745,"btn('pulse','L · Pulse')","btn('leap','Jump')+btn('pulse','L · Pulse')");
 after(3759," if(key==='settings'){options(true);return}");
 line(3767,"'roll','swing'","'roll','swing','leap'");
 after(3773," if(k==='KeyV'&&a.phase!=='talk')selectHero(1-runner);");
 replace(3778,3778," if(k==='KeyJ'||k==='KeyX')arcAction('strike');if(k==='KeyK')arcAction('roll');if(k==='Space'){if(driving())jump();else arcAction('leap')}if(k==='KeyL')arcAction('pulse')");
}
