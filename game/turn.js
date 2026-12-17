// An assisted turn has to fit both the far face of the tower and the exit
// avenue. Use an actual corner as the pivot, with the body moving through the
// same sweep as any other web. The exit tangent is parallel to the new street.
function cornerGrip(r,sign){
 const v=Math.hypot(r.dx,r.dz);
 if(!assist||v<19||abs(p.vy)>23||p.clearance<5||r.wall>.04)return;
 let course=Math.atan2(r.dx,r.dz),heading=Math.round(course/(PI/2))*PI/2;
 if(abs(course-heading)>.48)return;
 const X=Math.round(sin(heading)),Z=Math.round(cos(heading));
 const H=sign*Z,V=-sign*X;
 let best=null,score=Infinity;
 for(let b of r.near){
   if((b.tag!=='building'&&b.tag!=='roof')||b.h<p.y+3.5||b.base>p.y-1||b.w<4||b.d<4)continue;
   const ax=b.x+(X-H)*b.w,az=b.z+(Z-V)*b.d,dx=ax-r.x,dz=az-r.z;
   const ahead=dx*X+dz*Z,radius=dx*H+dz*V;
   if(ahead<-.4||ahead>Math.min(18,v*.34)||radius<6||radius>26)continue;
   const reach=Math.max(radius,v*.21);
   const cost=abs(reach-13)+ahead*.49;
   if(reach-radius>1.8||cost>=score)continue;
   const y=Math.min(b.h-.22,p.y+4.6);
   if(flightRay(r.near,r.x,p.y+.4,r.z,dx,y-p.y-.4,dz,0,0,b)<.9998)continue;
   let x=r.x,z=r.z,ok=true;
   for(let j=0;j<=11;j++){
     const a=Math.min(j,9)*PI/18;
     const out=reach*sin(a),inside=-radius*cos(a)+(j>9?(j-9)*8:0);
     const xx=ax+X*out+H*inside,zz=az+Z*out+V*inside;
     if(flightRay(r.near,x,p.y,z,xx-x,0,zz-z,1.16,2.5)<1||
        j<=9&&flightRay(r.near,xx,p.y+.4,zz,ax-xx,y-p.y-.4,az-zz,0,0,b)<.9998){
       ok=false;break
     }
     x=xx;z=zz
   }
   if(!ok)continue;
   score=cost;
   best={ax,az,y,s:sign,reach:Math.max(7,ahead),len:Math.hypot(dx,dz,y-p.y),building:b,age:0,
     fx:X,fz:Z,corner:true,pace:v,angle:0,startY:p.y,run:Math.max(0,ahead),radius,reachOut:reach,
     tension:0,peak:0,starting:p.y}
 }
 if(best){
   rope=best;r.lastGrip=best.building;r.crest=0;r.quality=0;r.flipDuration=0;r.follow=null;
   gameAudio.cast();
   side=-sign;r.turnReady=false;r.turnAt=elapsed;r.turns++;r.autowing=false;airJump=true;
   placeCab()
 }
}
function sweepCorner(r,b,dt){
 const {fx:X,fz:Z,pace,s}=b;
 let step=pace*dt;
 if(b.run>0){let lead=Math.min(step,b.run);b.run-=lead;step-=lead}
 b.angle=Math.min(PI/2,b.angle+step/Math.hypot(b.reachOut*cos(b.angle),b.radius*sin(b.angle)));
 const out=b.reachOut*sin(b.angle)-b.run,inside=-b.radius*cos(b.angle);
 const tx=b.ax+X*out+Z*s*inside,tz=b.az+Z*out-X*s*inside;
 r.dx=(tx-r.x)/dt;r.dz=(tz-r.z)/dt;
 // Let the knees swing outward while the view catches up with the new avenue.
 const facing=Math.atan2(X,Z)+s*b.angle;
 r.theta+=Math.atan2(sin(facing-r.theta),cos(facing-r.theta))*(1-Math.exp(-dt*19));
 p.vy=mix(p.vy,1.2,1-Math.exp(-dt*12));
 b.len=Math.hypot(b.ax-tx,b.az-tz,b.y-p.y-p.vy*dt);
 b.tension=mix(b.tension,clamp(pace*pace/b.radius/106,.4,1),1-Math.exp(-dt*18));
 if(b.angle>=PI/2){
   r.dx=Z*s*pace;r.dz=-X*s*pace;
   r.theta+=Math.atan2(sin(facing-r.theta),cos(facing-r.theta));
   p.vy=Math.max(5.2,p.vy);r.rate=0;
   unhook(false,false);r.flow=clamp(r.flow+.14);chain++;
   r.cornerExit=elapsed;r.turnReady=false
 }
}
