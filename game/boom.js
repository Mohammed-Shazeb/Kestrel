// Analytic critically damped tracking. The desired view and the obstacle
// correction live on separate springs, so a pillar can't reset the framing.
function settleView(s,name,value,rate,dt,angular=false){
 let v=name+'V',from=s[name];
 if(from==null||dt>.36){s[v]=0;return s[name]=value}
 let gap=from-value;
 if(angular)gap=Math.atan2(sin(gap),cos(gap));
 const carry=(s[v]||0)+rate*gap,decay=Math.exp(-rate*dt);
 s[v]=((s[v]||0)-rate*carry*dt)*decay;
 return s[name]=value+(gap+carry*dt)*decay
}
function flightCamera(dt){
 const a=cam,r=route,reduced=prefs.reducedMotion;
 const s=r.view??={yaw:r.theta+(a.yaw||0),pitch:a.pitch||.2,roll:a.roll||0,dist:a.dist||4.9,f:a.f||.89,lead:a.lead||0};
 const speed=sweepEase(Math.hypot(p.v,p.vy),7,88),v=clamp((p.v-5)/44);
 const alt=sweepEase(p.y,13,145),drop=sweepEase(-p.vy,0,67),rise=sweepEase(p.vy,0,30);
 const surface=sweepEase(p.clearance,2,21);
 const opening=r.launch===0&&!ground?1-sweepEase(elapsed,0,2.85):0;
 const release=elapsed-r.releasedAt;
 const toss=sweepEase(release,0,.29)*(1-sweepEase(release,.32,1.19))*r.releasePower;
 const lean=clamp((p.bank||0)*1.7,-1,1);
 const catchLift=rope?sweepEase(rope.age,.04,.40):0;
 let pitch=.132+alt*.252+drop*.723-rise*.253;
 pitch=mix(pitch,.268+r.wings*.043,r.wings);
 if(r.diving)pitch=.74+.54*drop;
 if(r.zip)pitch=clamp(.19-Math.atan2(p.vy,p.v)*.54,-.26,.86);
 pitch=mix(pitch,.123+alt*.087+drop*.258-rise*.262,catchLift*.94);
 pitch=ground?(r.perched?.237:.152):mix(.155,pitch,surface);
 pitch=mix(pitch,-.35,r.wall);
 pitch=reduced?mix(.2,pitch,.55):pitch+.128*opening+.114*toss;
 // Track an unwrapped world bearing. Turning control rotates the player
 // immediately but cannot flick the lens around on a one-frame mouse event.
 const skew=opening*.69+(r.diving?.167:0)+lean*.11+clamp(p.vx*.006,-.135,.135)+r.releaseSide*.285*toss;
 const yaw=r.theta+(r.orbitInput||0)+(reduced?0:skew);
 a.yaw=settleView(s,'yaw',yaw,drag?.look?27:reduced?24:15.3,dt,true)-r.theta;
 a.pitch=settleView(s,'pitch',clamp(pitch+r.look,-.67,1.31),r.look?17:r.wall>.18?12:8.55,dt);
 const bank=-lean*.152-.115*opening+.129*toss*r.releaseSide-clamp(r.rate*.027,-.07,.07);
 a.roll=settleView(s,'roll',reduced?0:bank,9.2,dt);
 const impact=1-sweepEase(elapsed-(r.caught??-10),.02,.62);
 const lens=.917-.147*speed-(r.zip?.038:0)-.057*impact+.047*toss;
 a.f=settleView(s,'f',reduced?.889:lens,10.4,dt);
 const dist=(ground?(r.perched?3.85:4.75):5.56+v*.61+speed*.74+alt*.58+.59*r.wings-(reduced?0:.57*toss))*Math.max(1,Math.min(1.67,.76*h/w));
 a.dist=settleView(s,'dist',dist,9.3,dt);
 const tilt=a.pitch+mix(.058,.024,v),z=-a.dist*cos(tilt);
 a.lead=settleView(s,'lead',clamp(p.vx*.032-lean*.39,-.48,.48)*(reduced?.4:1),10,dt);
 a.x=z*sin(a.yaw)-a.lead*cos(a.yaw);
 a.z=p.z+z*cos(a.yaw)+a.lead*sin(a.yaw);
 a.y=p.y+sin(tilt)*a.dist;
 if(p.clearance<4)a.y=Math.max(a.y,p.y+.22-.24*p.clearance);
 avoidCamera(a,dt)
}
function avoidCamera(a,dt){
 const r=route;if(!r||!r.close)return;
 const sy=sin(r.theta),cy=cos(r.theta),start=p.y+.15;
 const arm=r.arm??={lift:0},pad=.24;
 const moving=p.y<23&&r.dynamic?.length;
 function cast(x,y,z,t=0){
   const dx=x*cy+z*sy,dz=z*cy-x*sy;
   const X=r.x+t*r.dx,Y=start+t*p.vy,Z=r.z+t*r.dz;
   let hit=flightRay(r.close,X,Y,Z,dx,y,dz,pad);
   if(moving)hit=Math.min(hit,flightRay(r.dynamic,X,Y,Z,dx,y,dz,.214));
   if(Y+Math.min(0,y)<12.4){
     for(let i=1;i<=16;i++){
       let k=i/16;if(k>hit)break;
       let x=X+dx*k,z=Z+dz*k,h=roadHeight(x,z);
       if(z>=648&&z<=1080&&Y<h-.45)h=0;
       if(Y+y*k<h+.25){hit=(i-1)/16;break}
     }
   }
   return hit
 }
 let dx=a.x,dy=a.y-start,dz=a.z-p.z;
 const length=Math.max(.001,Math.hypot(dx,dy,dz)),pitch=Math.atan2(dy,Math.hypot(dx,dz));
 let raw=cast(dx,dy,dz),safe=raw*length;
 // Project the next two positions against the boom and its tip path.
 // A short onset guard keeps the lens on the same side of a nearby wall.
 if(p.prep<=0&&Math.hypot(p.v,p.vy)>4&&dt<.4){
   for(let lead of [.064,.138]){
     const soon=cast(dx,dy,dz,lead);
     if(soon<.998)safe=Math.min(safe,length*soon+lead*8.6)
   }
   const X=r.x+cy*dx+sy*dz,Z=r.z+cy*dz-sy*dx;
   const approaching=flightRay(r.close,X,a.y,Z,r.dx*.124,p.vy*.124,r.dz*.124,pad);
   if(approaching<1&&raw===1)safe=Math.min(safe,length*(.69+.31*approaching))
 }
 const requested=clamp(1-sweepEase(safe,1.15,4.18));
 let lift=settleView(arm,'lift',requested,requested>arm.lift?21:9.8,dt);
 if(lift>.002||raw*length<1.92){
   const room=cast(0,3.84,0)*3.84;
   if(room>1.64){
     const maxRise=1.505;
     const minTilt=raw*length<1.92?Math.acos(clamp(raw*Math.hypot(dx,dz)/2.3)):pitch;
     const tilt=Math.max(pitch,minTilt,mix(pitch,maxRise,lift));
     const newLen=mix(length,Math.min(room,3.83),clamp((tilt-pitch)/Math.max(.03,maxRise-pitch)));
     const factor=newLen*cos(tilt)/Math.max(.01,Math.hypot(dx,dz));
     const X=dx*factor,Z=dz*factor,Y=sin(tilt)*newLen,test=cast(X,Y,Z);
     if(test*newLen>=Math.min(2,raw*length)){
       dx=X;dy=Y;dz=Z;raw=test;
       a.pitch=tilt-.029;
       safe=Math.max(safe,raw*newLen);
       arm.lift=Math.max(lift,clamp((tilt-pitch)/Math.max(.03,maxRise-pitch)))
     }
   }
 }
 // Very low roof overhang plus a wall immediately behind the camera.
 // Pick the free shoulder instead of placing the lens inside the hood.
 if(Math.hypot(dx,dy,dz)*raw<1.42){
   let best=raw*Math.hypot(dx,dy,dz),yaw=a.yaw;
   for(let off of [1.21,-1.21,1.82,-1.82,2.55,-2.55,PI]){
     let x=-sin(yaw+off)*2.74,z=-cos(yaw+off)*2.74,t=cast(x,.39,z);
     if(t*2.74>best+.08){
       best=t*2.74;raw=t;dx=x;dz=z;dy=.39;a.pitch=.13;a.yaw=yaw+off;safe=best;
       if(t===1)break
     }
   }
 }
 const full=Math.max(.001,Math.hypot(dx,dy,dz)),limit=raw*full;
 const target=Math.min(limit,Math.max(1.54,safe));
 let reach=settleView(arm,'radius',target,target<(arm.radius||0)?26:10,dt);
 if(reach>limit){arm.radius=reach=limit;arm.radiusV=Math.min(0,arm.radiusV)}
 const k=clamp(reach/full);
 a.x=dx*k;a.z=p.z+dz*k;a.y=start+dy*k;
 a.f*=.674+.326*sweepEase(reach,1.24,3.88);
 r.vision=k
}
