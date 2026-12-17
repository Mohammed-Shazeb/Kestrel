/*
Kestrel free flight. The rope load, launch timing and follow-through adapt
src/game/motion/strand.js from https://github.com/earthtojake/swingverse
revision 70a364b21116f8b1626de5af959a2d9dea8ff33d. Integrated with Kestrel's
120 Hz collision solver, assisted aerial chains and hand animation.

MIT License

Copyright (c) 2026 Thompson Labs LLC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

function sweepEase(x,a,b){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
// The timing strip, pose and launch acceleration read the very same load.
function linePhase(r,b){
 const across=Math.hypot(r.dx,r.dz),angle=Math.atan2(p.vy,across);
 const loaded=sweepEase(b.age,.107,.275)*sweepEase(Math.max(b.peak||0,b.tension),.07,.53)
      *sweepEase(across,7,19)*sweepEase(Math.hypot(across,p.vy),12,29);
 return {angle,across,loaded,quality:loaded*sweepEase(angle,-.016,.185)*(1-.54*sweepEase(angle,.73,1.13))}
}
function releaseArc(r,b,manual,open){
 const {angle,across,loaded,quality}=linePhase(r,b);
 const speed=Math.hypot(across,p.vy),rush=sweepEase(speed,57,93);
 const late=sweepEase(angle,.145,.47),use=open?loaded*sweepEase(angle,-.21,.18):0;
 const grade=open?quality:0;
 const sweep=use*clamp(((manual?.95:.63)-angle-.2*rush)*.76,0,manual?.055+.255*late:.079+.048*rush);
 const gain=grade*(manual?(4+.112*Math.min(speed,65))*(1-.56*late):3.7)*(1-.86*rush);
 // Reeling stores one launch per grip. A short tap stays queued through
 // the bottom of the arc. A taut line and a rising release pay out more.
 const charge=open&&b.reel?clamp(b.reel/.19):0;
 const takeoff=b.fromGround?sweepEase(b.age,.08,.21):0;
 const load=Math.max(loaded,sweepEase(b.peak||0,.15,.67)*sweepEase(b.age,.1,.29),takeoff);
 const spring=open?load*sweepEase(p.vy,-16,7):0;
 const rising=(speed+gain)*sin(angle+sweep);
 const bonus=spring*(charge*(14+5*sweepEase(speed,20,57))+
    (manual?6.4:takeoff*5.4)+(manual?3.2*(1-late):0));
 const lift=Math.min(bonus,Math.max(0,flightLimits.up-rising));
 const up=rising+lift;
 if(charge&&lift>0)airJump=false;
 r.flow=clamp((r.flow||0)+(grade-.26)*(manual?.33:.145),0,manual?1:Math.max(.64,r.flow||0));
 r.releasePower=open?clamp(.22*use+.65*grade+.30*sweepEase(up,4,19)*loaded):0;
 r.releaseSpin=abs(p.steer)>.53?2:manual&&late>.65?0:(r.flips||0)%3;
 r.releaseSide=b.s;r.flipDuration=0;r.crest=0;
 const height=p.clearance;
 // A flip needs enough space for the feet at full reach. Look through its
 // projected arc, including the shoulder clearance on the way to the next grip.
 if(grade>.28&&up>3.6&&height>3.6&&!prefs.reducedMotion){
   const duration=clamp(.86-speed*.00265+.055*late,.62,.87);
   const scale=clamp((speed+gain)*cos(angle+sweep)/Math.max(1,across),.5,1.2);
   let x=r.x,y=p.y,z=r.z,room=true;
   for(let i=1;i<=6;i++){
     let t=duration*i/6;
     let X=r.x+r.dx*t*scale,Y=p.y+up*t-13*t*t,Z=r.z+r.dz*t*scale;
     if(Y<2.5||flightRay(r.near,x,y,z,X-x,Y-y,Z-z,.89,1.22)<1){room=false;break}
     x=X;y=Y;z=Z
   }
   if(room){r.flipDuration=duration;r.flips=(r.flips||0)+1}
 }
 if(assist&&grade>.23){
   const coast=clamp((up+2)/28,.30,1.04);
   r.crest=elapsed+Math.max(r.flipDuration,coast);
 }
 if(!prefs.clearView){
   if(charge&&lift>4)tip('High launch',.64);
   else if(manual&&grade>.65)tip(late>.6?'High release':'Fast release',.64);
 }
 r.follow=(sweep||gain||lift)?{age:0,span:.146+.033*rush,gain,sweep,lift}:null;
 r.quality=grade;
 r.autowing=open&&b.age>.12;
 p.released=r.releasedAt=elapsed
}
// Apply the final pull over the hand's follow-through. Pay out a fixed
// impulse independent of frame rate, rotating the velocity without teleporting.
function releaseFollow(r,dt){
 const f=r.follow;if(!f)return;
 const a=1-f.age/f.span;
 f.age=Math.min(f.span,f.age+dt);
 const b=1-f.age/f.span,share=(a*a-b*b)*1.5-.5*(a*a*a-b*b*b);
 const planar=Math.hypot(r.dx,r.dz);
 if(f.age>=f.span||planar<3)r.follow=null;
 if(planar<3)return;
 const angle=f.sweep*share,cs=cos(angle),sn=sin(angle),speed=Math.hypot(planar,p.vy);
 const pay=1+f.gain*share/speed;
 const scale=pay*Math.max(0,cs-sn*p.vy/planar);
 r.dx*=scale;r.dz*=scale;p.vy=pay*(p.vy*cs+planar*sn)+f.lift*share
}
// A small, coarse simulation at cast time rejects tempting grips that would
// drag a fast fall into a parapet or immediately hide the line behind a roof.
function arcCost(r,b,ax,ay,az,speed){
 let x=r.x,y=p.y,z=r.z,vx=r.dx,vy=p.vy,vz=r.dz,penalty=0;
 const span=clamp(9/Math.max(speed,1),.102,.165);
 for(let n=0;n<7;n++){
   vy-=26*span;
   const dx=ax-x,dy=ay-y,dz=az-z,d=Math.hypot(dx,dy,dz)||.001;
   const approach=(dx*vx+dy*vy+dz*vz)/d;
   const bend=(vx*vx+vy*vy+vz*vz-approach*approach)*.5*span/d;
   const pull=clamp(bend+3-approach,0,n<1?19:35)/d;
   vx+=pull*dx;vy+=pull*dy;vz+=pull*dz;
   if(flightRay(r.near,x,y,z,vx*span,vy*span,vz*span,.88,1.08)<1)return penalty+82-7*n;
   x+=vx*span;y+=vy*span;z+=vz*span;
   if(y<2.6)penalty+=10;
   if((n===1||n===3)&&flightRay(r.near,x,y+.42,z,ax-x,ay-y-.42,az-z,.025,.025,b)<.999)return penalty+40;
   if(dx*sin(r.theta)+dz*cos(r.theta)<-7)break
 }
 return penalty
}
function pullLine(r,b,dt,up,dx,dy,dz,d,ahead){
 const nx=dx/d,ny=dy/d,nz=dz/d;
 const fast=b.fast,low=clamp((11-p.clearance)/9);
 const taut=sweepEase(b.age+low*.08,.045-.041*fast,.15-.098*fast);
 const live=1-sweepEase(-ahead/d,.41,.78);
 const v=Math.hypot(r.dx,r.dz);
 // Project the drive onto the swing plane. Rapid descents convert a portion
 // of the energy that the catch absorbs into forward motion.
 const hx=sin(r.theta),hz=cos(r.theta),dot=nx*hx+nz*hz;
 let tx=hx-nx*dot,ty=-ny*dot,tz=hz-nz*dot;
 let inverse=1/Math.max(.45,Math.hypot(tx,ty,tz));
 tx*=inverse;ty*=inverse;tz*=inverse;
 const pace=54+r.flow*23+(p.boosting?7:0);
 const pump=(3.4+16*(1-sweepEase(v,13,pace)))*live*taut*dt;
 r.dx+=pump*tx;r.dz+=pump*tz;p.vy+=pump*(ty<0?.24:1)*ty;
 // Predict clearance against intermediate rooftops as well as the ground.
 let urgent=low;
 for(let i=1;i<=3&&urgent<1;i++){
   const t=.193*i,h=p.y+t*(p.vy-7*t);
   const floor=levelAt(r.x+r.dx*t,r.z+r.dz*t,h+8,r.near);
   urgent=Math.max(urgent,1-sweepEase(h-floor,2.3,6.8))
 }
 const radial=nx*r.dx+ny*p.vy+nz*r.dz;
 const speed=Math.hypot(v,p.vy),off=Math.sqrt(Math.max(0,speed*speed-radial*radial));
 if(radial>0&&ahead>0&&p.vy<speed*.17&&v>9){
   const k=(1-Math.exp(-dt*7.8))*taut*(1-urgent)*(1-fast)*sweepEase(off/speed,.39,.74);
   const change=radial*k;
   r.dx-=nx*change;r.dz-=nz*change;p.vy-=ny*change;
   const keep=speed/Math.max(.1,Math.hypot(r.dx,r.dz,p.vy));
   r.dx*=keep;r.dz*=keep;p.vy*=keep
 }
 p.vy-=dt*25*live*taut*(1-urgent)*(p.vy<0?.48+.17*r.flow:-.15*sweepEase(p.vy,0,9));
 const reel=(up?14.8:2.05+3.35*Number(p.boosting))*(1-urgent)+urgent*29;
 const take=taut*reel*sweepEase(ny,.05,.53)*sweepEase(ahead,-15,4);
 const ideal=Math.max(5,Math.min(b.rest,d)-take*dt);
 const inwards=r.dx*nx+p.vy*ny+r.dz*nz;
 const tangent2=Math.max(0,r.dx*r.dx+r.dz*r.dz+p.vy*p.vy-inwards*inwards);
 const radius=Math.sqrt(Math.max(0,ideal*ideal-dt*dt*tangent2));
 const load=Math.max(0,(d-radius)/dt-inwards);
 const reserve=p.vy<0?p.vy*p.vy/Math.max(5,p.clearance-6):0;
 const limit=mix(137+Math.min(76,tangent2/d),Math.max(320+tangent2/d,reserve),Math.max(fast,urgent));
 const tension=Math.min(load,limit*taut*dt);
 const work=-tension*(2*inwards+tension);
 r.dx+=tension*nx;p.vy+=tension*ny;r.dz+=tension*nz;
 if(work>0&&fast&&p.vy<0){
   const along=r.dx*tx+p.vy*ty+r.dz*tz;
   const refund=Math.min((310+420*urgent)*dt,Math.sqrt(along*along+.89*fast*work)-abs(along));
   if(flightRay(r.close,r.x,p.y,r.z,tx*7,p.vy*.10,tz*7,.92,1.08)===1){
     r.dx+=tx*refund;p.vy+=ty*refund;r.dz+=tz*refund
   }
 }
 // Suppress lateral pull into the attachment face. Preserve the component
 // along the line while steering with the shoulders.
 const lateral=r.dx*hz-r.dz*hx;
 const margin=.64+.038*v;
 if(abs(lateral)>margin){
   const cross=nx*hz-nz*hx;
   const rate=(fast*169+106+60*abs(p.steer))*dt;
   const correction=clamp((clamp(lateral,-margin,margin)-lateral)/Math.max(.07,1-cross*cross),-rate,rate);
   r.dx+=correction*(hz-nx*cross);r.dz+=correction*(-hx-nz*cross);p.vy-=correction*ny*cross
 }
 // A clutch pays out under a sharp load. Retain a separate unstretched
 // length so the next step can recover slack instead of snapping the pose.
 b.rest=Math.max(ideal,d-.68);
 b.len=Math.max(b.rest,Math.hypot(dx-r.dx*dt,dy-p.vy*dt,dz-r.dz*dt));
 b.tension=mix(b.tension,clamp(tension/dt*.023+take*.014),1-Math.exp(-dt*18));
 b.peak=Math.max(b.tension,(b.peak||0)-dt*1.2)
}
