// A point launch aims at an exposed roof edge in the facing direction.
// Integrate the path as bounded velocities through the normal collision sweep.
function findZip(r){
 let best=null,cost=Infinity;
 const fx=sin(r.theta),fz=cos(r.theta);
 for(const b of r.near){
   if(!['building','roof'].includes(b.tag)||Math.min(b.w,b.d)<1.55||b.h<8)continue;
   let x0=b.x-b.w+1.15,x1=b.x+b.w-1.15,z0=b.z-b.d+1.15,z1=b.z+b.d-1.15;
   let dist=(b.x-r.x)*fx+(b.z-r.z)*fz;
   const lead=clamp(dist,16,94);
   const x=clamp(r.x+lead*fx,x0,x1),z=clamp(r.z+lead*fz,z0,z1);
   for(let h=0;h<3;h++){
     let tx=h===0?x:clamp(h===1?r.x:x,x0,x1),tz=h===0?clamp(r.z,z0,z1):z;
     const dx=tx-r.x,dz=tz-r.z,dy=b.h+1.006-p.y;
     const fwd=dx*fx+dz*fz,side=dx*fz-dz*fx,len=Math.hypot(dx,dy,dz);
     if(len>98||fwd<4||abs(side)>Math.min(49,10+fwd*1.08)||dy>60||dy< -63||len<10)continue;
     const score=abs(fwd-37)*.44+abs(side)*1.08+abs(dy-7)*.43;
     if(score>=cost)continue;
     // A sliver at the front edge of a higher tier isn't a landing site.
     if(levelAt(tx,tz,500,r.near)>b.h+.04)continue;
     let gx=clamp(r.x,b.x-b.w,b.x+b.w),gz=clamp(r.z,b.z-b.d,b.z+b.d);
     if(flightRay(r.near,r.x,p.y+.31,r.z,gx-r.x,b.h-p.y-.31,gz-r.z,.02,.03,b)<.992)continue;
     let bend=3.2+.36*Math.max(0,dy)+.054*len;
     const span=Math.hypot(dx,dz);
     // Follow the same curve at a bounded speed. A high roof needs extra time
     // on the rising segment, not an abrupt clamp that loses vertical travel.
     let clear=true,clock=[0];
     const slices=32;
     for(let i=0;i<slices;i++){
       const u=i/slices,yp=p.y+dy*u+4*bend*u*(1-u),xp=r.x+dx*u,zp=r.z+dz*u;
       const vy0=dy+4*bend*(1-2*u),vy1=vy0-8*bend/slices;
       if(yp>305||flightRay(r.near,xp,yp,zp,dx/slices,(vy0+vy1)*.5/slices,dz/slices,.48,1)<.9999||
          flightRay(r.near,xp,yp+.34,zp,gx-xp,b.h-yp-.34,gz-zp,0,0,b)<.997){clear=false;break}
       clock.push(clock[i]+Math.max(.31,Math.hypot(span,(vy0+vy1)*.5)/59,vy0/flightLimits.up,-vy1/flightLimits.down)/slices);
     }
     if(!clear)continue;
     cost=score;
     best={age:0,duration:clock[slices],clock,progress:0,dx,dy,dz,bend,target:{x:gx,y:b.h,z:gz},surface:b,fire:false};
   }
 }
 return best
}
function askZip(){
 if(!route||route.zip||p.prep>0||mapOpen||state!=='playing')return;
 const target=findZip(route);
 if(!target){tip(p.y<18?'Swing up with E to reach the rooftops':'Face a nearby roof edge to zip',1.35);return}
 if(rope)unhook(false,false);
 route.zipping=.24;
 route.autowing=false
}
function beginZip(r){
 const zip=findZip(r);
 r.zipping=0;if(!zip)return;
 r.zip=zip;r.perched=false;r.gliding=r.glide=false;r.releasePower=0;
 gameAudio.cast();
 r.autowing=false;r.airTime=.2;r.wall=0;r.wallDelay=.2;
 ground=false;r.water=r.carried=false;r.rideKey=null;
 p.jumpAt=-9;p.vy=0;airJump=false;
}
function guideZip(r,dt){
 let zip=r.zip;
 zip.fire||=!!(held.Space||held.Lift);
 const u=zip.progress,t=zip.clock,n=t.length-1;
 zip.age=Math.min(zip.age+dt,zip.duration);
 const i=Math.min(n-1,Math.floor(u*n));
 let j=i;
 while(j<n-1&&zip.age>t[j+1])j++;
 const v=zip.progress=(j+(zip.age-t[j])/(t[j+1]-t[j]))/n;
 const k=(v-u)/dt;
 r.dx=zip.dx*k;r.dz=zip.dz*k;
 p.vy=(zip.dy+4*zip.bend*(1-v-u))*k;
 if(v>=1)zip.arrived=true
}
function finishZip(r){
 const a=r.zip;
 if(!a)return;
 const t=a.target;
 if(!a.arrived&&(!r.near.includes(a.surface)||flightRay(r.near,r.x,p.y+.34,r.z,t.x-r.x,t.y-p.y-.34,t.z-r.z,0,0,a.surface)<.996||ground)){
    r.zip=null;cool=.08;return
 }
 if(!a.arrived)return;
 r.zip=null;airJump=true;cool=.08;
 if(a.fire){
   p.vy=22;r.dx=sin(r.theta)*32;r.dz=cos(r.theta)*32;p.v=32;
   r.launch=elapsed;r.releasePower=1;r.releaseSide=side;r.releaseSpin=1;r.flipDuration=prefs.reducedMotion?0:.73;r.quality=1;
   p.jumpAt=p.released=r.releasedAt=elapsed;ground=false;r.autowing=true;
   r.airTime=0;r.wallDelay=.25;
 }else{
   r.dx=r.dz=p.v=p.vx=0;p.vy=Math.min(0,p.vy);
 }
}
