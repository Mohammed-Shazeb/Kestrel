// Trails retain world coordinates, never frame-buffer pixels. Project against the live city depth.
const wake=(()=>{
 // Low-discrepancy particles move in a periodic volume fixed in city space.
 // Expanding the nibs in clip space gives a legible brush edge at any altitude.
 const grit=program(`
 attribute vec3 p;
 attribute vec2 shape;
 uniform vec3 eye,wind;
 uniform vec4 cam;
 uniform vec2 angle;
 uniform float seconds,force;
 varying vec4 tone;
 vec3 projectAir(vec3 d){
   vec2 plane=mat2(angle.y,angle.x,-angle.x,angle.y)*d.xz;
   return vec3(plane.x, d.y*cos(cam.z)+plane.y*sin(cam.z),plane.y*cos(cam.z)-d.y*sin(cam.z));
 }
 void main(){
   float seed=fract(dot(p,vec3(.93,2.13,3.71)));
   vec3 drift=vec3(1.84,.12,-.97)*seconds*(.59+seed*.66);
   vec3 cell=mod(p+drift-eye+vec3(17.),34.)-vec3(17.);
   vec3 at=projectAir(cell);
   vec3 travel=projectAir(wind)*(.006+.028*seed)*(.37+.77*force);
   vec2 outDir=vec2(at.x*travel.z-travel.x*at.z,at.y*travel.z-travel.y*at.z);
   float norm=max(.0001,length(outDir));
   vec2 side=vec2(-outDir.y,outDir.x)/norm;
   float u=shape.x;
   vec3 v=at-travel*(u-.15);
   float spread=norm/max(1.,at.z*at.z);
   float fade=(1.-smoothstep(12.,16.85,length(cell)))*smoothstep(.9,3.2,at.z);
   fade*=smoothstep(.008,.047,spread)*(1.-smoothstep(.32,.64,spread));
   fade*=smoothstep(.13,.34,length(at.xy)/max(.1,at.z));
   v.xy+=side*(shape.y*(1.-u*.81)+.31*sin(4.5*u+seed*12.))*v.z*(.00064+.00083*seed);
   vec2 xy=mat2(cos(cam.w),sin(cam.w),-sin(cam.w),cos(cam.w))*v.xy;
   gl_Position=vec4(xy*vec2(2.*cam.y/cam.x,2.*cam.y),v.z*1.00025-.18,v.z);
   vec3 shade=mix(vec3(.54,.86,1.),vec3(1.,.895,.688),smoothstep(-9.,9.,cell.x));
   if(seed<.073)shade=vec3(1.,.37,.26);
   tone=vec4(shade,fade*force*(.22+.46*seed)*(1.-u*.95));
 }`,`varying vec4 tone;void main(){gl_FragColor=tone;}`);
 const gritBuffer=gl.createBuffer(),nib=gl.getAttribLocation(grit,'shape'),dust=[];
 let seed=31223;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*34;
 for(let i=0;i<596;i++){
   let x=rand(),y=rand(),z=rand();
   for(let [u,v] of [[0,-1],[0,1],[1,1],[1,1],[1,-1],[0,-1]])dust.push(x,y,z,u,v)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gritBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dust),gl.STATIC_DRAW);
 let airX,airY,airZ,pressure=0,airAt=-1;
 function windGrit(a,speed){
   let k=1-Math.exp(-clamp(time-airAt,0,.2)*14);
   if(time-airAt>.22||time<airAt)k=1;
   airAt=time;
   airX=mix(airX??0,(route?.dx??p.vx)-1.8,k);airY=mix(airY??0,p.vy,k);airZ=mix(airZ??0,(route?.dz??p.v)+.97,k);
   const catchWake=route?1-sweepEase(elapsed-(route.caught??-10),.014,.58):0;
   pressure=mix(pressure,clamp(sweepEase(speed,23,87)*.8+catchWake*.25+(route?.diving?.12:0)),k);
   if(pressure<.025)return;
   gl.useProgram(grit);uf(grit,'eye',a.x,a.y,a.z);uf(grit,'angle',sin(a.yaw),cos(a.yaw));uf(grit,'cam',w/h,a.f,a.pitch,a.roll);
   uf(grit,'wind',airX,airY,airZ);uf(grit,'seconds',time);uf(grit,'force',pressure);
   gl.bindBuffer(gl.ARRAY_BUFFER,gritBuffer);
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(nib);
   gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(nib,2,gl.FLOAT,false,20,12);
   meter.calls++;meter.tri+=(tier===0?217:596)*2;
   gl.depthMask(false);gl.enable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,(tier===0?217:596)*6);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.disableVertexAttribArray(nib);gl.disableVertexAttribArray(0)
 }
 const tail=[[],[]],data=new Float32Array(2*30*6*4);
 const vb=gl.createBuffer(),sh=program(`
 attribute vec3 p;attribute float alpha;
 uniform vec3 eye;uniform vec4 cam;uniform vec2 angle;varying float strength;
 void main(){
   vec3 a=p-eye;vec2 r=mat2(angle.y,angle.x,-angle.x,angle.y)*a.xz;
   float depth=r.y*cos(cam.z)-a.y*sin(cam.z);vec2 u=vec2(r.x,a.y*cos(cam.z)+r.y*sin(cam.z));
   u=mat2(cos(cam.w),sin(cam.w),-sin(cam.w),cos(cam.w))*u;
   gl_Position=vec4(u*vec2(2.*cam.y/cam.x,2.*cam.y),depth*1.00025-.18,depth);
   strength=alpha*smoothstep(1.4,4.15,depth);
 }`,`varying float strength;uniform vec3 hue;void main(){gl_FragColor=vec4(hue,strength);}`);
 const attr=gl.getAttribLocation(sh,'alpha');let written=0,last=-9,owner=-1;
 function reset(){for(let a of tail)a.length=0;last=airAt=-9;pressure=0}
 function point(v,sign){let fade=clamp(1-(time-v.at)/.18),width=sign*v.width*fade;data[written++]=v.x+width*v.cos;data[written++]=v.y+width*.28;data[written++]=v.z-width*v.sin;data[written++]=v.opacity*fade**1.5}
 function draw(camera){
   if(!windMode||prefs.reducedFX||ground||state!=='playing'||inArena()||p.prep>0){reset();return}
   if(owner!==runner||time-last>.15){reset();owner=runner}
   const speed=relativeSpeed(),k=clamp((speed-16)/30),a=positioned(camera);
   windGrit(a,speed);
   written=0;
   const deploy=heroes.stats.wing;
   for(let j=0;j<2;j++){
     const history=tail[j];
     if(time-last>=.011&&k>.01){
       let tip=heroes.tips[j],x=p.x+tip.x,y=p.y-1+tip.y,z=p.z+tip.z;
       if(route)[x,z]=townPoint(tip.x,tip.z);
       const v=history.length<26?{}:history.shift();
       v.at=time;v.x=x;v.y=y;v.z=z;v.width=.009+.009*deploy+.007*(route?.quality||0);
       v.sin=sin(a.yaw);v.cos=cos(a.yaw);v.opacity=k*(.21+.28*deploy+.15*(rope?.tension||0)+.17*(route?.quality||0));
       history.push(v)
     }
     while(history.length&&time-history[0].at>.18)history.shift();
     for(let i=1;i<history.length;i++){
       let u=history[i-1],v=history[i];
       point(u,-1);point(v,-1);point(v,1);point(v,1);point(u,1);point(u,-1)
     }
   }
   if(time-last>=.011)last=time;
   if(!written)return;
   gl.useProgram(sh);uf(sh,'eye',a.x,a.y,a.z);uf(sh,'angle',sin(a.yaw),cos(a.yaw));uf(sh,'cam',w/h,a.f,a.pitch,a.roll);
   if(runner)uf(sh,'hue',.47,.97,1);else uf(sh,'hue',1,.876,.79);
   gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(attr,1,gl.FLOAT,false,16,12);
   meter.calls++;meter.tri+=Math.floor(written/12);
   gl.depthMask(false);gl.enable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,written/4);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.disableVertexAttribArray(attr);gl.disableVertexAttribArray(0)
 }
 return {reset,draw}
})();
function relativeSpeed(){return Math.hypot((route?.dx??p.vx)-2.3,p.vy,(route?.dz??p.v)+1.2)}
function slipstream(){
 if(ground||!windMode||prefs.reducedFX||state!=='playing'||p.prep>0)return;
 const speed=relativeSpeed(),k=sweepEase(speed,39,88);
 const catchTime=elapsed-(route?.caught??-2),boostTime=elapsed-(p.surge??-3);
 const surge=Math.max(0,1-Math.min(catchTime/.56,boostTime/.49));
 if(k<.02&&!surge)return;
 // Sparse split highlights on the very edge of the image. The body and
 // horizon remain unobstructed, even in a near-vertical dive.
 const g=ctx,a=positioned(cam),vx=(route?.dx??p.vx),vz=(route?.dz??p.v);
 const f=vx*sin(a.yaw)+vz*cos(a.yaw),forward=f*cos(a.pitch)-p.vy*sin(a.pitch);
 if(forward<8)return;
 const u=clamp((vx*cos(a.yaw)-vz*sin(a.yaw))/forward,-.55,.55);
 const v=clamp((p.vy*cos(a.pitch)+f*sin(a.pitch))/forward,-.65,.65);
 const ox=w*.5+(u*cos(a.roll)-v*sin(a.roll))*h*a.f,oy=h*.5-(u*sin(a.roll)+v*cos(a.roll))*h*a.f;
 g.save();
 for(let i=0;i<(tier?30:16);i++){
    let [angle,offset,rate,shade]=strokes[i],t=(time*(2.03+rate*1.53)+offset)%1;
    const x=w*(.5+cos(angle)*(.414+.21*t)),y=h*(.5+sin(angle)*(.389+.21*t));
    const dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy)||1,wide=(.5+shade*.97)*h/890;
    const span=(.022+.113*rate)*(k+.58*surge);
    g.globalAlpha=(.11+.165*shade)*sin(PI*t)*Math.min(1,k+.4*surge);
    g.fillStyle=i%4===0?'#ffdeae':'#ebf6ff';
    g.beginPath();g.moveTo(x,y);
    g.lineTo(x+dx*span-dy/d*wide,y+dy*span+dx/d*wide);
    g.lineTo(x+dx*span*1.05+dy/d*wide,y+dy*span*1.05-dx/d*wide);
    g.closePath();g.fill()
 }
 g.restore()
}
