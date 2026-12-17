module.exports = function movement(replace, after) {
 replace(1179,1351,String.raw`
// The controller uses world x/z in route and world y in p. p.z is an odometer
// for the original HUD; it is never used to integrate a free-roam position.
const flightLimits = Object.freeze({
 gravity:25, diveGravity:49, speed:88, down:93, up:45, reach:104,
 radius:.47, halfHeight:1, groundSpeed:5.85, sprint:9.1,
 deploySpeed:14, stallSpeed:9, autoDelay:.32, minGlide:5.9, exitHeight:2.85
});
function makeRoam(){
 route={x:0,z:p.z,theta:0,look:0,dx:0,dz:p.v,rate:0,angle:0,bank:0,alt:0,
  distance:0,wall:0,wallX:0,wallZ:0,nextRoll:0,yawInput:0,pitchInput:0};
 resetFlight();p.x=0;airTrails=[];return route
}
function resetFlight(){
 let r=route;if(!r)return;
 Object.assign(r,{orbitInput:0,wings:0,wingState:'folded',glide:false,diving:false,
  flow:0,flips:0,flipDuration:0,follow:null,quality:0,crest:0,lastGrip:null,releasePower:0,releaseSide:1,releaseSpin:0,launch:-9,perched:false,zipping:0,zip:null,
  releasedAt:-100,autowing:false,airTime:0,reverse:false,carried:false,water:false,
  stroke:0,splashAt:-10,wetKick:false,swimSpeed:0,
  turnReady:true,turnCount:0,turnScan:0,turns:0,turnAt:-10,cornerExit:-10,
  arm:null,view:null,vision:1,wallX:0,wallZ:0,wallDelay:0,wall:0,airBrake:0,dynamic:[],px:Infinity,pz:Infinity,
  nearX:Infinity,nearZ:Infinity,failAt:-10,oldAction:false,oldBrake:false,oldDive:false});
 p.released=p.landed=p.surge=p.vault=-10;p.boosting=false;p.locked=false;
 refreshFlight(r)
}
function refreshFlight(r){
 if(Math.max(abs(r.x-r.px),abs(r.z-r.pz))>10){
  r.near=nearby(r.x,r.z,128);r.px=r.x;r.pz=r.z
 }
 // Keep the small collision and camera working set separate from long-range anchors.
 if(Math.max(abs(r.x-r.nearX),abs(r.z-r.nearZ))>5){
  r.close=r.near.filter(b=>abs(r.x-b.x)<b.w+21&&abs(r.z-b.z)<b.d+21);
  r.nearX=r.x;r.nearZ=r.z
 }
}
function recenterFlight(){
 orbit=orbitYaw=0;
 if(route){route.orbitInput=route.yawInput=route.pitchInput=0}
}
function roadHeight(x,z){
 if(z<576||z>1152)return 0;
 let slope=clamp(Math.min(z-576,1152-z)/72);
 if(abs(x)<12.65)return 12*slope;
 return abs(abs(x)-212)<8?11*slope:0
}
function levelAt(x,z,eye,area){
 let y=Math.max(roadHeight(x,z),pavementAt(x,z));
 if(z>=648&&z<=1080&&eye<y-.2)y=0;
 for(let b of area)if(abs(x-b.x)<=b.w+.445&&abs(z-b.z)<=b.d+.445&&eye>=b.h+.74)y=Math.max(y,b.h);
 return y
}
function placeCab(){
 if(!rope||!route)return;
 let dx=rope.ax-route.x,dz=rope.az-route.z,t=route.theta;
 rope.x=dx*cos(t)-dz*sin(t);rope.z=p.z+dx*sin(t)+dz*cos(t);
}
// Segment vs an expanded box. Signed axis of entry is used to slide along
// blocking planes. Returning 1 means the end of the segment was reachable.
let flightAxis=0;
function flightHit(b,x,y,z,dx,dy,dz,pad=0,vertical=0){
 let lo=-Infinity,hi=1,axis=0,u,v,t,q=x-b.x,r=b.w+pad;
 if(abs(dx)<1e-9){if(abs(q)>=r-1e-7)return 1}
 else {
  u=(-r-q)/dx;v=(r-q)/dx;if(u>v){t=u;u=v;v=t}
  lo=u;hi=Math.min(hi,v);axis=dx>0?-1:1;if(hi<=0||lo>=hi)return 1
 }
 q=z-b.z;r=b.d+pad;
 if(abs(dz)<1e-9){if(abs(q)>=r-1e-7)return 1}
 else {
  u=(-r-q)/dz;v=(r-q)/dz;if(u>v){t=u;u=v;v=t}
  if(u>lo){lo=u;axis=dz>0?-3:3}hi=Math.min(hi,v);if(hi<=0||lo>=hi)return 1
 }
 if(abs(dy)<1e-9){if(y<=b.base-vertical+1e-7||y>=b.h+vertical-1e-7)return 1}
 else {
  u=(b.base-vertical-y)/dy;v=(b.h+vertical-y)/dy;if(u>v){t=u;u=v;v=t}
  if(u>lo){lo=u;axis=dy>0?-2:2}hi=Math.min(hi,v);if(hi<=0||lo>=hi)return 1
 }
 // A box enclosing the ray origin cannot block a cast out of that box.
 if(lo<-.00001)return 1;
 flightAxis=axis;return Math.max(0,lo)
}
function flightRay(boxes,x,y,z,dx,dy,dz,pad=0,tall=pad,ignore=null){
 let first=1;
 for(let b of boxes){
  if(b===ignore||Math.abs(x-b.x)>b.w+pad+Math.abs(dx)||Math.abs(z-b.z)>b.d+pad+Math.abs(dz))continue;
  let k=flightHit(b,x,y,z,dx,dy,dz,pad,tall);if(k<first)first=k
 }
 return first
}
function reachableAnchor(r,legacy=false){
 let X=sin(r.theta),Z=cos(r.theta),v=Math.hypot(r.dx,r.dz),best=null,cost=Infinity;
 const advance=legacy?clamp(v*.81,31,49):clamp(19+v*.54,25,58);
 const rise=legacy?clamp(78-p.y*.61,29,61):clamp(32+v*.25+Math.max(0,-p.vy)*.38+Math.max(0,22-p.y)*.85-9*(r.look||0),31,70);
 const prefer=legacy&&abs(p.vx)>6?Math.sign(p.vx):side;
 function attempt(b,x,y,z){
  let dx=x-r.x,dz=z-r.z,dy=y-p.y,ahead=dx*X+dz*Z,across=dx*Z-dz*X;
  if(ahead<7.5||dy<(!legacy&&p.vy< -27?12:6.7)||abs(across)>Math.min(50,1.28*ahead+5))return;
  let len=Math.hypot(dx,dy,dz);
  if(len>flightLimits.reach||len<13)return;
  let s=across>0?1:-1;
  let score=abs(ahead-advance)+abs(abs(across)-16)*.61+abs(dy-rise)*.61+(s===prefer?0:legacy?15:7);
  if(!legacy){
    const fall=sweepEase(-p.vy,32,63)*sweepEase(p.clearance,25,60);
    if(dy<Math.max(22,abs(across)*.72)*fall)return;
    score+=Math.max(0,20-dy)*1.6+Math.max(0,Math.hypot(ahead,across)-dy*1.25)*.28;
    if(r.lastGrip===b)score+=13;
    if(abs(across)<3)score+=5;
  }
  if(score>=cost)return;
  // No aim points in the sky. A useful point on the far side of any
  // intervening facade is rejected, even if the target itself is visible.
  if(flightRay(r.near,r.x,p.y+.42,r.z,dx,dy-.42,dz,0,0,b)<.9999)return;
  if(!legacy){
    score+=arcCost(r,b,x,y,z,v);
    if(score>=cost)return
  }
  best={ax:x,az:z,y,s,reach:ahead,len,rest:len,age:0,tension:0,peak:0,starting:p.y,building:b};
  cost=score
 }
 for(let b of r.near){
  if(b.h<p.y+6.7||b.tag==='prop'||b.tag==='deck'||b.w<.02||b.d<.02)continue;
  let x0=b.x-b.w,x1=b.x+b.w,z0=b.z-b.d,z1=b.z+b.d;
  let sy=clamp(p.y+rise,b.base+.03,b.h-.07),u=Math.min(.32,b.w*.36),v=Math.min(.32,b.d*.36);
  if(r.x<=x0||r.x>=x1){
   let x=r.x<=x0?x0:x1,z=clamp(r.z+advance*Z,z0+v,z1-v);
   attempt(b,x,sy,z);
   if(b.d>9)attempt(b,x,sy,clamp(z-9*Z,z0+v,z1-v))
  }
  if(r.z<=z0||r.z>=z1){
   let z=r.z<=z0?z0:z1,x=clamp(r.x+advance*X,x0+u,x1-u);
   attempt(b,x,sy,z);
   if(b.w>9)attempt(b,clamp(x-9*X,x0+u,x1-u),sy,z)
  }
 }
 return best
}
function latch(){
 const r=route;if(!r||rope||r.wings>.001)return false;
 let target=reachableAnchor(r);
 if(!target){
  cool=.093;
  if(elapsed-r.failAt>4.5&&p.y>82&&tipTimer<=0){
   tip('No anchor in reach  /  Dive or turn toward a tower',1.45);r.failAt=elapsed
  }
  return false
 }
 rope=target;side=-target.s;airJump=true;r.autowing=false;r.follow=null;r.flipDuration=0;r.quality=0;
 gameAudio.cast();
 target.fast=sweepEase(Math.hypot(p.vy,r.dx,r.dz),49,80);
 target.fx=sin(r.theta);target.fz=cos(r.theta);
 r.lastGrip=target.building;
 if(target.fast>.36&&p.vy< -29)r.caught=elapsed;
 placeCab();
 if(ground||r.water){
  target.fromGround=true;
  ground=false;r.water=false;p.vy=17.5;p.jumpAt=elapsed;
  const push=clamp(8-r.dx*sin(r.theta)-r.dz*cos(r.theta),0,8);
  r.dx+=push*sin(r.theta);r.dz+=push*cos(r.theta)
 }
 return true
}
function unhook(kick=false,allowWings=true){
 let r=route;if(!rope||!r)return;
 const age=rope.age;
 if(age>.18&&allowWings){chain++;p.trick=0;p.trickLen=.44}
 releaseArc(r,rope,!!p.manual,allowWings);
 if(kick&&airJump){p.vy=Math.min(flightLimits.up,p.vy+9.2);airJump=false}
 p.manual=false;cool=allowWings?.115:.059;rope=null
}
function roamJump(){
 const r=route;if(!r||p.prep>0||r.glide)return;
 if(r.zip)return;
 if(rope){
  if(!rope.corner)rope.reel=Math.max(rope.reel||0,.135);
  return
 }
 if(r.perched){
   p.vy=18.6;p.jumpAt=r.launch=elapsed;r.perched=ground=false;airJump=true;
   r.dx=sin(r.theta)*20;r.dz=cos(r.theta)*20;p.v=20;return
 }
 if(r.wall>.25){
  r.dx+=r.wallX*8.5;r.dz+=r.wallZ*8.5;r.wallDelay=.28;p.vy=18;
  ground=false;airJump=false;p.jumpAt=elapsed;return
 }
 if(ground||airJump||r.water){
  p.jumpAt=elapsed;p.trick=0;
  if(ground||r.water)p.vy=14.8;
  else {
   // Allow a jump just after the web comes off. Never cap an existing
   // upward launch at the ordinary double-jump speed.
   const web=elapsed-r.releasedAt<.42&&(r.quality>.1||r.follow);
   p.vy=web?clamp(p.vy+13.5,10,flightLimits.up):Math.max(p.vy,clamp(p.vy+10.4,10,21))
  }
  if(!ground)airJump=false;
  ground=false;r.water=false;r.autowing=false;
 }
}
function glideControl(r,dt,manual,dive,swing,brake,v){
 const l=flightLimits;
 const tooClose=p.clearance<l.exitHeight+Math.max(0,-p.vy)*.15 ||
   flightRay(r.close,r.x,p.y,r.z,r.dx*.145,p.vy*.145,r.dz*.145,1.22,1)<1;
 const block=ground||r.water||rope||r.wall>.11||swing||dive||brake||tooClose;
 if(dive||ground||brake||tooClose)r.autowing=false;
 if(manual)r.autowing=false;
 const auto=prefs.autoGlide&&r.autowing&&elapsed-r.releasedAt>=Math.max(l.autoDelay,r.flipDuration||0);
 const request=manual||auto;
 let shouldOpen=!block&&request&&(r.glide?v>l.stallSpeed:v>=l.deploySpeed&&p.clearance>l.minGlide&&p.vy<13&&r.airTime>.16);
 if(r.glide!==!!shouldOpen){
  r.glide=!!shouldOpen;
  if(!r.glide)r.autowing=false
 }
 r.wings=clamp(r.wings+dt*(r.glide?3.85:(tooClose||ground?-14:-8.5)));
 if(ground)r.wings=0;
 r.wingState=r.wings===1?'deployed':r.wings===0?'folded':r.glide?'deploying':'folding'
}
// Lift rotates the incoming velocity in the vertical plane. Gravity and
// aerodynamic drag reduce total energy; pull-up trades speed for altitude.
function glidePhysics(r,dt,v,pull,steer){
 let lift=clamp((v-8)/13)*r.wings;
 p.vy-=flightLimits.gravity*dt;
 let speed=Math.hypot(v,p.vy),pitch=Math.atan2(p.vy,Math.max(.01,v));
 let aim=-.15-clamp((22-v)/22)*.33+(pull?.54:0)-abs(steer)*.058;
 let demand=(aim-pitch)*5+flightLimits.gravity/Math.max(13,speed);
 pitch+=clamp(demand,-1.37,2.65)*dt*lift;
 speed*=Math.exp(-dt*(.047+.00175*speed+.04*abs(steer)+.023*abs(demand)));
 let k=Math.max(.01,speed*cos(pitch))/Math.max(.01,v);
 r.dx*=k;r.dz*=k;p.vy=speed*sin(pitch)
}
function ropeStep(r,dt,up){
 let b=rope;b.age+=dt;
 let dx=b.ax-r.x,dz=b.az-r.z,dy=b.y-p.y,d=Math.hypot(dx,dy,dz);
 const ahead=dx*b.fx+dz*b.fz;
 if(d<4||dy<.95||d>flightLimits.reach+2||!r.near.includes(b.building)||
    flightRay(r.near,r.x,p.y+.42,r.z,dx,dy-.42,dz,0,0,b.building)<.9998){
   unhook(false,false);return
 }
 if(b.corner){sweepCorner(r,b,dt);return}
 const cruise=clamp(Math.hypot(r.dx,r.dz)/75);
 const exit=clamp(9+cruise*7.4+Math.max(0,dy-31)*.21,11,23);
 if(assist&&b.age>.225&&(ahead< -exit&&p.vy>6||p.vy>(b.reel?30:26)||ahead< -31||b.age>2.82)){
   unhook();return
 }
 pullLine(r,b,dt,up,dx,dy,dz,d,ahead)
}
function slideFlight(r,dt,climbing){
 const radius=flightLimits.radius;
 let t=dt,wall=null,wallSide=0;
 for(let i=0;i<3&&t>1e-7;i++){
  let dx=r.dx*t,dy=p.vy*t,dz=r.dz*t;
  if(abs(dx)+abs(dy)+abs(dz)<1e-9)break;
  let nearest=1,hit=null,axis=0;
  for(let b of r.close){
   // Allow the front of a grounded capsule to meet the deck just before
   // its center reaches the end of the grade.
   if(b.tag==='deck'&&ground&&p.y>=b.h+.88&&p.vy===0&&roadHeight(r.x,r.z)>b.h-.13)continue;
   if(abs(r.x-b.x)>b.w+radius+abs(dx)||abs(r.z-b.z)>b.d+radius+abs(dz)||
      p.y-1+Math.min(dy,0)>b.h||p.y+1+Math.max(dy,0)<b.base)continue;
   const contact=flightHit(b,r.x,p.y,r.z,dx,dy,dz,radius,1);
   if(contact<nearest){nearest=contact;hit=b;axis=flightAxis}
  }
  r.x+=dx*nearest;r.z+=dz*nearest;p.y+=dy*nearest;
  if(!hit)break;
  t*=1-nearest;
  if(axis===2){
   p.y=hit.h+1;p.vy=0;
  }else if(axis===-2){
   p.y=hit.base-1;p.vy=Math.min(0,p.vy);
   if(rope)unhook(false,false)
  }else{
   let sign=Math.sign(axis);
   if(abs(axis)===1){r.dx=0;r.x=hit.x+sign*(hit.w+radius+.00002)}
   else {r.dz=0;r.z=hit.z+sign*(hit.d+radius+.00002)}
   if(rope)unhook(false,false);
   if(climbing&&hit.tag!=='prop'&&hit.tag!=='cable'&&hit.tag!=='lintel'&&hit.h>p.y-.98){
    wall=hit;wallSide=axis
   }
  }
 }
 if(wall){
  r.wallX=abs(wallSide)===1?Math.sign(wallSide):0;
  r.wallZ=abs(wallSide)===3?Math.sign(wallSide):0;
  r.follow=null;r.flipDuration=0;
  if(r.wall<.08&&climbing&&p.v>20)p.vy=Math.max(p.vy,Math.min(27,8+p.v*.32));
  p.vy=mix(Math.max(3.8,p.vy),p.boosting?20:13.2,1-Math.exp(-dt*13));
  r.wallH=wall.h;airJump=true;ground=false
 }
 if(!wall&&r.wall>.48&&p.y>r.wallH+.985&&p.y<r.wallH+1.54&&p.vy>0&&r.wallDelay<=0){
  r.wallDelay=.26;p.vy=Math.max(5.6,p.vy*.52);p.vault=elapsed;
  r.dx-=r.wallX*4;r.dz-=r.wallZ*4
 }
 r.wall=mix(r.wall,wall?1:0,1-Math.exp(-dt*21));
 if(r.wall<.002)r.wall=0
}
function freeStep(dt){
 const r=route||makeRoam(),l=flightLimits;
 if(p.prep>0){
  p.prep-=dt;
 if(p.prep<=0){p.v=27;r.dz=27;p.vy=6;p.started=1;p.jumpAt=r.launch=0;p.clearance=p.y-1}
  return
 }
 elapsed+=dt;cool-=dt;tipTimer-=dt;flip-=dt;r.wallDelay-=dt;
 refreshFlight(r);
 const oldX=r.x,oldZ=r.z,oldy=p.y,was=ground,carried=r.carried;
 let steering=clamp(Number(!!(held.KeyD||held.ArrowRight))-Number(!!(held.KeyA||held.ArrowLeft))+(drag?.x||0)+padControl.steer,-1,1);
 const up=!!(held.Space||held.Lift),brake=!!(held.KeyS||held.ArrowDown||held.Brake);
 const dive=!!(held.KeyFalling||held.KeyQ||held.Dive)&&!ground&&!r.water;
 const swing=!!(held.KeyE||held.Mouse)&&!brake&&!dive&&!r.zip&&!r.zipping;
 const boost=!!(held.ShiftLeft||held.ShiftRight||held.Boost);
 const forward=!!(held.KeyW||held.ArrowUp||held.Forward||boost);
 const manualWing=!!(held.KeyG||held.Glide);
 const wasGlide=r.glide;
 if(abs(steering)<.86||!swing){r.turnReady=true;r.turnCount=0}
 else if(assist&&!ground&&r.turnReady&&rope&&!rope.corner){
   r.turnCount+=dt;
   if(r.turnCount>.10&&r.turnScan<elapsed){
     cornerGrip(r,Math.sign(steering));r.turnScan=elapsed+.062
   }
 }
 if(elapsed-r.cornerExit<.19&&!r.turnReady)steering=0;
 r.rate=mix(r.rate,steering*(ground?2.72:r.glide?1.63:2.06),1-Math.exp(-dt*14.5));
 let mouse=clamp(r.yawInput,-dt*6.5,dt*6.5);r.yawInput-=mouse;
 const yaw=rope?.corner?0:r.rate*dt+mouse;
 r.theta+=yaw;r.look=mix(r.look,clamp(r.pitchInput,-.56,.72),1-Math.exp(-dt*12));
 p.steer=mix(p.steer||0,clamp(steering+mouse/dt*.21,-1,1),1-Math.exp(-dt*11));
 const X=sin(r.theta),Z=cos(r.theta);
 r.airTime=ground?0:r.airTime+dt;
 if(!swing){p.locked=false;r.crest=0}
 if(elapsed-r.releasedAt>3.1&&!rope)r.flow=Math.max(0,r.flow-dt*.215);
 if(rope&&up&&!rope.corner)rope.reel=Math.min(.19,(rope.reel||0)+dt);
 if(rope&&!swing){p.manual=true;unhook(false,!brake&&!dive)}
 r.diving=dive;r.reverse=false;
 if(dive||brake||manualWing||r.zip){r.follow=null;r.flipDuration=0}
 let v=Math.hypot(r.dx,r.dz);
 if(r.zip&&(brake||dive)){r.zip=null;airJump=true;}
 glideControl(r,dt,manualWing,dive,swing||r.zipping||r.zip,brake,v);
 if(r.zipping>0){
   r.zipping=Math.max(0,r.zipping-dt);
   if(!r.wings)beginZip(r)
 }
 if(swing&&!rope&&!p.locked&&cool<=0&&p.vy<=(r.crest?15:22)&&r.wall<.16&&(!r.crest||elapsed>=r.crest))latch();
 if(up&&(ground||r.water)&&!r.oldAction)roamJump();
 r.oldAction=up;
 if(boost&&!p.boosting&&!ground&&!r.water&&!r.glide&&r.wings<.05&&elapsed-(p.surge??-3)>1.2){
  r.dx+=X*13;r.dz+=Z*13;p.surge=elapsed;
 }
 p.boosting=boost;
 // Active wall contact requires forward input every step, not a permanent latch.
 const pushing=(forward||swing||up)&&!brake&&!dive;
 if(r.zip)guideZip(r,dt);
 else if(r.water&&!rope){
  const target=brake?0:forward?(boost?6.8:3.65):0;
  const k=1-Math.exp(-dt*(brake?8:forward?4.3:3.1));
  r.dx=mix(r.dx,X*target,k);r.dz=mix(r.dz,Z*target,k);
  if(Math.hypot(r.dx,r.dz)<.015)r.dx=r.dz=0;
  p.vy=0;
 }else if(ground){
  const reverse=brake&&!held.Brake&&!forward;
  const target=brake?(reverse?-3.35:0):forward?(boost?l.sprint:l.groundSpeed):0;
  const k=1-Math.exp(-dt*(brake?13.5:11));
  r.dx=mix(r.dx,X*target,k);r.dz=mix(r.dz,Z*target,k);
  r.reverse=r.dx*X+r.dz*Z<-.12;
  if(abs(r.dx)+abs(r.dz)<.015){r.dx=0;r.dz=0}
  if(!carried)p.vy=Math.min(0,p.vy)
 }else{
  // Steering redirects a fraction of momentum without creating speed.
  let turn=yaw*(r.glide?.97:rope?.73:forward||swing||dive?.82:.35);
  let c=cos(turn),s=sin(turn),x=r.dx*c+r.dz*s,z=r.dz*c-r.dx*s;
  r.dx=x;r.dz=z;
  v=Math.hypot(x,z);
  if(r.glide)glidePhysics(r,dt,v,up,steering);
  else{
   let long=x*X+z*Z,lat=x*Z-z*X;
   const driving=forward||swing||dive;
   const push=rope?(up?8:3.2):dive?11.8:swing?9.5:forward?11:0;
   const cap=rope?54+r.flow*24:dive?62:swing?47+r.flow*17:39;
   long+=dt*push*clamp((cap-long)/9);
   if(r.wall>.05&&pushing)long=Math.max(1.5,long);
   lat*=Math.exp(-dt*(rope?2.6:driving?2.1:.18));
   const dragFactor=Math.exp(-dt*(brake?4.5:rope||swing||elapsed-r.releasedAt<2?.012+.00039*v:.032+.00081*v));
   r.dx=(X*long+Z*lat)*dragFactor;r.dz=(Z*long-X*lat)*dragFactor;
   const hang=!rope&&!dive&&elapsed-r.releasedAt<1.6?r.quality*(1-sweepEase(abs(p.vy),1.1,7.4)):0;
   p.vy-=dt*(dive?l.diveGravity:l.gravity*(1-.34*hang));
   if(!rope&&r.follow)releaseFollow(r,dt);
   if(brake&&p.vy<0)p.vy*=Math.exp(-dt*1.75);
   if(rope)ropeStep(r,dt,up)
  }
 }
 let speed=Math.hypot(r.dx,r.dz);
 if(speed>l.speed){r.dx*=l.speed/speed;r.dz*=l.speed/speed}
 p.vy=clamp(p.vy,-l.down,l.up);
 if(p.y>305&&p.vy>0)p.vy*=Math.exp(-dt*7);
 const fallSpeed=p.vy;
 slideFlight(r,dt,pushing&&!r.zip&&r.wallDelay<=0);
 // A ramp is a solid wedge. Only step onto its surface from above or
 // along its grade. Keep the lower channel open below the level deck.
 if((r.z<648||r.z>1080)&&r.z>576&&r.z<1152){
  const center=abs(r.x)<100?0:Math.sign(r.x)*212;
  const lateral=r.x-center,width=(center?8:12.65)+l.radius;
  if(abs(lateral)<width&&roadHeight(center,r.z)>Math.max(oldy,p.y)-1+.215){
   if(abs(oldX-center)>=width-.0001){
    r.x=center+Math.sign(oldX-center)*(width+.00002);r.dx=0
   }else{
    r.z=oldZ;r.dz=0
   }
   if(rope)unhook(false,false)
  }
 }
 const endX=cityBounds.x+cityBounds.offshore,endZ=cityBounds.z+cityBounds.offshore;
 if(abs(r.x)>endX){r.x=clamp(r.x,-endX,endX);r.dx=0}
 if(abs(r.z)>endZ){r.z=clamp(r.z,-endZ,endZ);r.dz=0}
 if((abs(r.x)>endX-26||abs(r.z)>endZ-26)&&(!r.edge||elapsed-r.edge>6)){
  tip('City limit  /  Turn back or open the map',2.5);r.edge=elapsed
 }
 p.y=Math.min(325,p.y);
 r.distance+=Math.hypot(r.x-oldX,r.z-oldZ);p.z=r.distance;p.x=0;
 p.v=Math.hypot(r.dx,r.dz);p.vx=r.dx*Z-r.dz*X;
 let floorY=1+levelAt(r.x,r.z,Math.max(oldy,p.y),r.close);
 const inChannel=waterAt(r.x,r.z)&&!crossLink(r.x,r.z);
 const water=inChannel&&floorY<1.18;
 // Keep the collision capsule on the surface while the rig swims below it.
 if(water)floorY=beyondShore(r.x,r.z)?.91:1.02;
 p.clearance=Math.max(0,p.y-floorY);
 ground=p.y<=floorY+(was?.21:r.water?.16:.001)&&p.vy<=0;
 if(ground){p.y=floorY;p.vy=0;p.clearance=0}
 const swimming=r.water;
 r.water=ground&&water&&!r.zip;
 if(r.water){
  if(!swimming){
   if(rope)unhook(false,false);
   const damp=Math.min(.52,7/Math.max(1,p.v));
   r.dx*=damp;r.dz*=damp;p.v*=damp;p.vx*=damp;
   r.splashAt=elapsed;r.stroke=0;
   r.follow=null;r.glide=r.autowing=r.diving=false;r.wingState='folded';
   r.wings=r.wall=r.airTime=r.flipDuration=r.quality=r.flow=chain=0;
   if(!r.swimHint){tip(padControl.guide('Swim  W  /  Sprint  Shift  /  Leap  Space'),2.8);r.swimHint=true}
  }
  ground=false;airJump=true;
  r.swimSpeed=sweepEase(p.v,.12,3.65);
  r.stroke=(r.stroke+dt*(2.5+2.45*r.swimSpeed+.45*p.v))%(2*PI);
  if(swing&&!r.wetKick){p.vy=10.5;r.wetKick=true;r.water=false;p.jumpAt=elapsed}
 }
 if(!swing)r.wetKick=false;
 r.carried=false;
 if(p.y<22)vehicles(dt,oldy);
 if(r.carried)r.water=false;
 if(r.zip)finishZip(r);
 if(ground){
  if(!was){
   p.landed=elapsed;p.impact=clamp(-fallSpeed/37,.2,1);
   r.follow=null;r.flipDuration=r.flow=r.quality=0;
   airJump=true;chain=0
  }
  if(rope)unhook(false,false);
  r.wings=0;r.glide=false;r.wingState='folded';r.diving=false;
  p.runPhase=((p.runPhase||0)+dt*p.v*2*PI/2.8)%(2*PI)
 }
 r.perched=ground&&!r.carried&&p.y>16&&p.v<.64&&!forward&&!brake&&elapsed-(p.landed||0)>.29;
 if(was&&!ground&&p.vy<=0)p.jumpAt=elapsed-.36;
 p.reach=0;p.spread=r.wings;
 p.bank=mix(p.bank,clamp((r.glide?.54:.36)*p.steer+.007*p.vx+.135*(rope?.s||0),-.59,.59),1-Math.exp(-dt*7.5));
 // The swept slide or a moving vehicle can bring a new edge across the line
 // after the constraint pass. Reject it before presenting this frame.
 if(rope){
   const dx=rope.ax-r.x,dy=rope.y-p.y,dz=rope.az-r.z;
   if(flightRay(r.near,r.x,p.y+.42,r.z,dx,dy-.42,dz,0,0,rope.building)<.9998||flightHit(rope.building,r.x,p.y+.42,r.z,dx,dy-.42,dz)<.9998)unhook(false,false);
   else rope.len=Math.max(rope.len,Math.hypot(dx,dy,dz))
 }
 placeCab()
}


`)
 replace(3812,3841,String.raw`
function shoot(){
 if(rope||p.y>ceilingAt(wrap(p.z))+7||p.vy>13)return;
 if(route){latch();return}
 const z=wrap(p.z);
 // Story chase and challenges use the periodic central avenue. Wrap actual
 // facade coordinates, never the strand itself once attached.
 const valid=b=>b.tag!=='prop'&&b.z>=0&&b.z<=period;
 let near=nearby(p.x,z,99).filter(valid);
 if(z>period-98){
  for(let b of nearby(p.x,0,99))if(valid(b))near.push({...b,z:b.z+period})
 }
 let target=reachableAnchor({x:p.x,z,theta:0,dx:p.vx,dz:p.v,near},true);
 if(!target){cool=.055;return}
 rope=target;rope.x=target.ax;rope.z=p.z+target.az-z;
 gameAudio.cast();
 side=-target.s;
 if(ground){p.vy=18.9;p.jumpAt=elapsed;p.vault=-5;p.launch=elapsed;ground=false}
 flip=0;airJump=true;
}
`)
 after(3843,` if(route){unhook(extra);return}
 `)
 replace(3856,3856,'')
 after(3974,` if(route&&!(p.prep>0))return flightCamera(dt);`)
 replace(3992,3992,` a.roll=mix(a.roll,prefs.reducedMotion?0:ready?-.01*sin(time*.36):-p.bank*.13+.025*(p.shock||0)*sin(78*time)-(rope?rope.s*.017:0),t);`)
 replace(4008,4008,' if(route)avoidCamera(a,dt);')

}

