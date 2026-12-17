// Import the packed Kestrel GLB layout directly into the city's existing WebGL framebuffer.
// All animation channels are local-space TRS. Neither the controller nor camera is a joint.
const heroes=(()=>{
 const {Vector3:V,Quaternion:Q,Matrix4:M,Euler:E}=RigMath;
 const models=[], stats={draws:0,clip:'',hand:null,wing:0}, tips=[new V(),new V()];
 const out=new V(),q0=new Q(),q1=new Q(),q2=new Q(),q3=new Q(),euler=new E();
 const s0=new V(),s1=new V(),s2=new V(),unitScale=new V(1,1,1);
 const tumble=new Q();
 const freeArm=['Clavicle','UpperArm','Forearm','Hand'],relaxed=freeArm.map(()=>new Q());
 const sides=[-1,1],suffix=s=>s>0?'.L':'.R';
 function ease(t){t=clamp(t);return t*t*(3-2*t)}
 const paletteArray=new Float32Array(64*16);
 let shaderSkin,bonesTex,whiteTex,ids,locs,active=null,action='',phase=0,runTime=0,blend=0,blendLen=.15,showWing=0;
 let turn=0;
 const display=Array.from({length:52},()=>new Q()),hip=new V(),sourceHip=new V(),scratchHip=new V();
 const vertex=`
 attribute vec3 p,normal,morph;
 attribute vec4 joints,weights,tangent;
 attribute vec2 uv0;
 uniform sampler2D bones;
 uniform vec4 cam;
 uniform vec3 delta;
 uniform vec2 angle;
 uniform float deploy,shadow,flex;
 varying vec2 uv;
 varying vec3 N,V,T,cloth;
 varying float bi;
 mat4 bone(float id){
   float v=(id+.5)/64.;
   return mat4(texture2D(bones,vec2(.125,v)),texture2D(bones,vec2(.375,v)),
               texture2D(bones,vec2(.625,v)),texture2D(bones,vec2(.875,v)));
 }
 void main(){
   mat4 skin=weights.x*bone(joints.x)+weights.y*bone(joints.y);
   if(weights.z>0.)skin+=weights.z*bone(joints.z);
   if(weights.w>0.)skin+=weights.w*bone(joints.w);
   vec3 pf=p+morph*deploy;
   if(deploy>0.)pf.z+=sin(uv0.x*3.14159)*sin(uv0.y*3.14159)*flex;
   vec3 vertex=(skin*vec4(pf,1.)).xyz;
   if(shadow>.5){vertex.xz-=vec2(.68,.42)*vertex.y;vertex.y=.018;}
   vec3 a=vertex+delta;
   vec2 r=mat2(angle.y,angle.x,-angle.x,angle.y)*a.xz;
   float depth=r.y*cos(cam.z)-a.y*sin(cam.z);
   vec2 u=vec2(r.x,a.y*cos(cam.z)+r.y*sin(cam.z));
   u=mat2(cos(cam.w),sin(cam.w),-sin(cam.w),cos(cam.w))*u;
   gl_Position=vec4(u*vec2(2.*cam.y/cam.x,2.*cam.y),depth*1.00025-.18,depth);
   N=mat3(skin)*normal;T=mat3(skin)*tangent.xyz;bi=tangent.w;uv=uv0;V=-a;cloth=p;
 }`;
 const fragment=`
 varying vec2 uv;varying vec3 N,V,T,cloth;varying float bi;
 uniform sampler2D albedo,grain;
 uniform vec4 tint,properties;
 uniform float theme,shadow,flash,paint;
 uniform vec3 sun;
 // Print in bind space so the two mirrored jacket panels form a single
 // folded-wing insignia, including on the simplified suit.
 float stripe(float y,float low,float high){
   return smoothstep(low-.035,low+.035,y)*(1.-smoothstep(high-.035,high+.035,y));
 }
 vec3 relayJacket(vec3 fabric){
   float sleeve=abs(cloth.x);
   vec3 navy=vec3(.105,.154,.287)*(.73+.37*fabric);
   vec3 scarlet=vec3(1.,.135,.215);
   float cuff=sleeve+.42*(cloth.y-1.52);
   navy=mix(navy,scarlet,stripe(100.*cuff,32.,35.));
   navy=mix(navy,vec3(1.,.74,.47),stripe(100.*cuff,36.,36.7));
   if(cloth.z>-.055||sleeve>.161)return navy;
   float x=sleeve/.151,y=(cloth.y-1.30)/.133;
   float top=.29+.62*x;
   float blade=stripe(y,-.26+1.05*x,top)*(1.-smoothstep(.94,1.,x));
   float feather=stripe(y,-.68+1.39*x,-.39+1.03*x)*(1.-smoothstep(.74,.80,x));
   float keel=stripe(y,-.99+3.05*x,.35-1.14*x);
   float beak=stripe(y,.33-.87*x,.74-2.3*x);
   navy=mix(navy,scarlet,max(feather,keel));
   return mix(navy,vec3(1.,.94,.76),max(beak,blade));
 }
 vec3 painted(vec3 fabric,vec3 n,vec3 v,vec3 l,float day){
   float part=properties.w;
   if(part==1.)fabric=relayJacket(fabric);
   if(part==2.)fabric=vec3(.98,.096,.156)*(.79+.31*fabric);
   if(part==3.)fabric=vec3(.05,.054,.125);
   if(part==4.)fabric=vec3(.86,.065,.16);
   if(part==5.)fabric=vec3(.21,.25,.38);
   float facing=clamp(dot(n,v),0.,1.),d=dot(n,l);
   float mid=smoothstep(-.10,-.035,d),light=smoothstep(.52,.59,d);
   vec3 shade=fabric*vec3(.47,.395,.665)+vec3(.029,.024,.084);
   vec3 c=mix(shade,fabric*vec3(.855,.805,.91)+vec3(.028,.024,.063),mid);
   c=mix(c,fabric*vec3(1.08,.96,.865)+vec3(.096,.061,.056),light);
   c*=mix(vec3(.85,.86,1.),vec3(1.),day);
   float shine=1.-properties.x;
   float gleam=smoothstep(.915+.055*shine,.963+.035*shine,dot(n,normalize(l+v)));
   c+=vec3(1.,.755,.55)*(.093+shine*.43)*gleam;
   // Two narrow, broken edge lights separated by a band of deep ink.
   float side=dot(n,vec3(-v.z,0.,v.x))+.38*n.y;
   vec3 rim=mix(vec3(.28,.82,1.),vec3(1.,.355,.235),smoothstep(-.25,.16,side));
   float edge=(1.-smoothstep(.26,.375,facing))*smoothstep(.12,.72,abs(side));
   c=mix(c,rim+.16*c,.91*edge);
   c=mix(vec3(.035,.022,.095),c,smoothstep(.075,.162,facing));
   return c+fabric*properties.z+flash*vec3(.76,.13,.075);
 }
 void main(){
   if(shadow>.5){gl_FragColor=vec4(theme==1.?vec3(.066,.077,.112):vec3(.022,.023,.052),1.);return;}
   vec4 tx=texture2D(albedo,uv);
   vec3 n=normalize(N),v=normalize(V);
   if(properties.y>0.){
      vec3 t=normalize(T-n*dot(n,T));
      vec2 m=texture2D(grain,uv).xy*2.-1.;
      n=normalize(n+properties.y*mix(1.,.14,paint)*(t*m.x+cross(n,t)*m.y*bi));
   }
   if(dot(n,v)<0.)n=-n;
   vec3 l=paint>.5?normalize(sun):normalize(vec3(.58,.81,-.42));
   float day=1.-step(.5,abs(theme-1.));
   if(paint>.5){
      gl_FragColor=vec4(painted(pow(tint.rgb,vec3(.45455))*tx.rgb,n,v,l,day),tx.a*tint.a);return;
   }
   vec3 base=tint.rgb*pow(tx.rgb,vec3(2.2));
   float diffuse=max(0.,dot(n,l));
   float rim=pow(1.-abs(dot(n,v)),3.);
   vec3 sky=mix(vec3(.39,.53,.98),vec3(.76,.86,1.),day);
   vec3 key=mix(vec3(.92,.68,.89),vec3(1.,.944,.85),day);
   vec3 rgb=base*(sky*(.37+.21*n.y)+key*(diffuse*.78+.19));
   float gloss=1.-properties.x;
   rgb+=pow(max(0.,dot(n,normalize(l+v))),14.+gloss*80.)*(.017+.52*gloss*gloss)*key;
   vec3 edge=mix(vec3(.06,.45,.94),theme==0.?vec3(1.,.046,.26):vec3(1.,.56,.26),smoothstep(-.48,.51,n.x));
   rgb+=rim*edge*mix(.32,.12,day)+base*properties.z;
   rgb+=max(dot(n,vec3(-.67,.3,.49)),0.)*.048*sky;
   rgb+=flash*vec3(.55,.09,.045);
   rgb=rgb/(1.+max(max(rgb.r,rgb.g),rgb.b)*.29);
   gl_FragColor=vec4(pow(max(rgb,vec3(.0)),vec3(.45455)),tx.a*tint.a);
 }`;
 function setup(){
   if(!gl.getExtension('OES_texture_float')||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS))
      throw Error('The heroes need vertex texture support. Enable graphics acceleration in Chrome or Edge.');
   shaderSkin=program(vertex,fragment);
   locs=['p','normal','uv0','joints','weights','morph','tangent'].map(n=>gl.getAttribLocation(shaderSkin,n));
   bonesTex=tex();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,64,0,gl.RGBA,gl.FLOAT,null);
   whiteTex=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 }
 async function load(id,low){
   const el=$(id),text=el.textContent.trim();
   let bytes;
   if(el.dataset.src){
     const response=await fetch(el.dataset.src,{signal:AbortSignal.timeout(45000)});
     if(!response.ok)throw Error('Missing hero model '+id);
     bytes=new Uint8Array(await response.arrayBuffer())
   }else bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(text):Uint8Array.from(atob(text),c=>c.charCodeAt(0));
   if(bytes.length<28)throw Error('Damaged character data');
   const view=new DataView(bytes.buffer),jsonSize=view.getUint32(12,true),start=28+jsonSize;
   if(view.getUint32(0,true)!==0x46546c67||bytes.length!==view.getUint32(8,true))throw Error('Damaged character data');
   const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonSize)));
   function read(i){
     let a=json.accessors[i],b=json.bufferViews[a.bufferView],type={5126:Float32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];
     if(!type||b.byteStride||a.sparse)throw Error('Unsupported GLB layout');
     return new type(bytes.buffer,start+b.byteOffset+(a.byteOffset||0),b.byteLength/type.BYTES_PER_ELEMENT);
   }
   const images=await Promise.all(json.images.map(async rec=>{
     let b=json.bufferViews[rec.bufferView],t=start+b.byteOffset;
     const src=URL.createObjectURL(new Blob([bytes.subarray(t,t+b.byteLength)],{type:rec.mimeType}));
     try{let im=new Image;im.src=src;await im.decode();
       gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
       let map=tex(im);gl.generateMipmap(gl.TEXTURE_2D);
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return map
     }finally{URL.revokeObjectURL(src)}
   }));
   const mapped=t=>t?images[json.textures[t.index].source]:whiteTex;
   const meshes=[],samples=[];
   for(let mesh of json.meshes)for(let pr of mesh.primitives){
     let a=pr.attributes,mat=json.materials[pr.material],pbr=mat.pbrMetallicRoughness;
     let fields=[a.POSITION,a.NORMAL,a.TEXCOORD_0,a.JOINTS_0,a.WEIGHTS_0,pr.targets?.[0].POSITION,a.TANGENT];
     envelope(samples,read(a.POSITION),read(a.JOINTS_0),read(a.WEIGHTS_0),pr.targets&&read(fields[5]));
     let buffers=fields.map(n=>{if(n==null)return null;
       let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,read(n),gl.STATIC_DRAW);return b});
     let index=gl.createBuffer(),indices=read(pr.indices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
     const part=mat.name==='Knit'?(mesh.name==='Jacket'?1:2):
        ({Fold:3,Seam:3,Red:4,Slate:5})[mat.name]||0;
     meshes.push({buffers,index,count:indices.length,wing:!!pr.targets,color:pbr.baseColorFactor,
        map:mapped(pbr.baseColorTexture),grain:mapped(mat.normalTexture),properties:[pbr.roughnessFactor,low?0:mat.normalTexture?.scale||0,mat.emissiveFactor?.[0]||0,part]})
   }
   let bind=read(json.skins[0].inverseBindMatrices),nodes=json.nodes.slice(0,52).map((j,i)=>({
     name:j.name,parent:-1,t:new V(...j.translation),q:new Q(),world:new M(),local:new M(),inverse:new M().fromArray(bind,16*i)
   }));
   let name={};nodes.forEach((n,i)=>{name[n.name]=i;for(let c of json.nodes[i].children||[])nodes[c].parent=i});
   ids=name;
   const flip=nodes.map(n=>name[n.name.replace(/\.[RL]$/,m=>m==='.R'?'.L':'.R')]);
   const clips={};
   for(let c of json.animations){
     let channels=c.channels.map(({target,sampler})=>{
       let sm=c.samplers[sampler];return {key:target.path,id:target.node,t:read(sm.input),v:read(sm.output)}
     });
     clips[c.name]={channels,duration:channels[0].t.at(-1)}
   }
   if(!clips.Glide||!meshes.some(m=>m.wing)||!name['Hand.R'])throw Error('Incomplete wing rig');
   return {id,nodes,clips,meshes,flip,samples:new Float32Array(samples)}
 }
 // Collect support vertices in 26 directions per bone from the two GLBs.
 // The samples retain their original weights, including at the knees and
 // elbows, so clearance follows the actual sleeve and shoe through a flip.
 function envelope(samples,vertices,joints,weights,morph){
   const best=new Float32Array(52*27).fill(-Infinity),indices=new Int32Array(best.length).fill(-1);
   for(let i=0;i<vertices.length;i+=3){
     const base=i/3*4,x=vertices[i]+(morph?.[i]||0),y=vertices[i+1]+(morph?.[i+1]||0),z=vertices[i+2]+(morph?.[i+2]||0);
     let k=27*joints[base];
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++,k++){
       const d=a*x+b*y+c*z;
       if(d>best[k]){best[k]=d;indices[k]=i}
     }
   }
   for(const i of new Set(indices)){
     if(i<0)continue;
     samples.push(vertices[i],vertices[i+1],vertices[i+2],morph?1:0,morph?.[i]||0,morph?.[i+1]||0,morph?.[i+2]||0);
     for(let j=i/3*4;j<i/3*4+4;j++)samples.push(joints[j]*16,weights[j]);
   }
 }
 const bounds=stats.bounds={x0:0,y0:0,z0:0,x1:0,y1:0,z1:0};
 const offset=new V();
 let previousRoute=null;
 function clearPose(m,dt){
   stats.correction=stats.penetration=0;
   if(route!==previousRoute){offset.set(0,0,0);previousRoute=route}
   if(!route||!route.close||inArena()||state==='ready')return;
   const r=route,co=cos(r.theta),si=sin(r.theta),v=m.samples,mat=paletteArray;
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
   for(let i=0;i<v.length;i+=15){
     if(v[i+3]&&showWing<.005)continue;
     const x=v[i]+showWing*v[i+4],y=v[i+1]+showWing*v[i+5],z=v[i+2]+showWing*v[i+6];
     let a=0,b=0,c=0;
     for(let j=i+7;j<i+15&&v[j+1]>0;j+=2){
       const w=v[j+1],k=v[j];
       a+=w*(mat[k]*x+mat[k+4]*y+mat[k+8]*z+mat[k+12]);
       b+=w*(mat[k+1]*x+mat[k+5]*y+mat[k+9]*z+mat[k+13]);
       c+=w*(mat[k+2]*x+mat[k+6]*y+mat[k+10]*z+mat[k+14]);
     }
     const u=a*co+c*si,h=c*co-a*si;
     x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,b);y1=Math.max(y1,b);z0=Math.min(z0,h);z1=Math.max(z1,h);
   }
   x0+=r.x;x1+=r.x;y0+=p.y-1;y1+=p.y-1;z0+=r.z;z1+=r.z;
   let loX=-1,loZ=-1,hiX=1,hiZ=1,hiY=1;
   let loY=r.water?-2:Math.max(-1,p.y-1-(p.clearance??1)-y0+.002);
   // Constrain the presentation to the same side of each solid as the
   // swept player body. Leave velocity, rope length and movement untouched.
   for(const b of r.close){
     if(abs(b.x-r.x)>b.w+1.7||abs(b.z-r.z)>b.d+1.7||p.y>b.h+1.67||p.y<b.base-1.7)continue;
     const tx=b.x-b.w,ux=b.x+b.w,tz=b.z-b.d,uz=b.z+b.d;
     const px=r.x<=tx?x1-tx:r.x>=ux?ux-x0:Infinity;
     const pz=r.z<=tz?z1-tz:r.z>=uz?uz-z0:Infinity;
     const py=p.y>=b.h+.999?b.h-y0:p.y<=b.base-.999?y1-b.base:Infinity;
     if(py===Infinity&&px===Infinity&&pz===Infinity)continue;
     if(py<=px&&py<=pz){
       if(p.y>b.h)loY=Math.max(loY,py+.002);else hiY=Math.min(hiY,-py-.013)
     }else if(px<=pz){
       if(r.x<=tx)hiX=Math.min(hiX,-px-.013);else loX=Math.max(loX,px+.013)
     }else{
       if(r.z<=tz)hiZ=Math.min(hiZ,-pz-.013);else loZ=Math.max(loZ,pz+.013)
     }
   }
   offset.multiplyScalar(Math.exp(-dt*23));
   const dx=offset.x=loX<=hiX?clamp(offset.x,loX,hiX):(loX+hiX)*.5;
   const dz=offset.z=loZ<=hiZ?clamp(offset.z,loZ,hiZ):(loZ+hiZ)*.5;
   const dy=offset.y=loY<=hiY?clamp(offset.y,loY,hiY):(loY+hiY)*.5;
   bounds.x0=x0+dx;bounds.x1=x1+dx;bounds.y0=y0+dy;bounds.y1=y1+dy;bounds.z0=z0+dz;bounds.z1=z1+dz;
   stats.penetration=Math.max(0,loX-dx-.013,dx-hiX-.013,loZ-dz-.013,dz-hiZ-.013,loY-dy-.002,dy-hiY-.013);
   stats.correction=offset.length();
   if(stats.correction<.00001)return;
   // Apply a rigid translation to the finished pose and both web sockets.
   const tx=dx*co-dz*si,tz=dx*si+dz*co;
   for(let j=0;j<52;j++){
     const k=j*16,e=m.nodes[j].world.elements;
     mat[k+12]+=tx;mat[k+13]+=dy;mat[k+14]+=tz;
     e[12]+=tx;e[13]+=dy;e[14]+=tz;
   }
 }
 const online=!!$('relay').dataset.src,pending=[],modelIds=['relay','prism','relay-low','prism-low'];
 let queue=Promise.resolve();
 function ensure(i){
   if(models[i])return Promise.resolve(models[i]);
   if(!pending[i]){
     pending[i]=queue.then(()=>load(modelIds[i],i>=2)).then(model=>{
        models[i]=model;stats.loaded=models.filter(Boolean).map(o=>o.id);return model
     }).finally(()=>{pending[i]=null});
     queue=pending[i].catch(()=>{})
   }
   return pending[i]
 }
 function current(i){return !!models[i+(tier===0?2:0)]}
 async function boot(){
   setup();
   if(online){await ensure(runner+(tier===0?2:0));return}
   // Read the full-resolution and performance versions offline. Mesh buffers stay resident.
   const all=await Promise.all(['relay','prism','relay-low','prism-low'].map((id,i)=>load(id,i>=2)));
   models.push(...all);stats.loaded=all.map(a=>a.id);
 }
 function sample(m,clip,t,mirror){
   const {nodes,clips,flip}=m,c=clips[clip];
   t=clip==='Land'?Math.min(c.duration,t):((t%c.duration)+c.duration)%c.duration;
   for(const ch of c.channels){
     let i=Math.min(ch.t.length-2,Math.max(0,floor(t/c.duration*(ch.t.length-1))));
     let u=clamp((t-ch.t[i])/(ch.t[i+1]-ch.t[i]));
     if(ch.key==='rotation'){
       let q=nodes[mirror?flip[ch.id]:ch.id].q;
       q.fromArray(ch.v,i*4).slerp(q0.fromArray(ch.v,i*4+4),u);
       if(mirror){q.y=-q.y;q.z=-q.z}
     }else if(ch.key==='translation'){
       scratchHip.fromArray(ch.v,i*3).lerp(s0.fromArray(ch.v,i*3+3),u);
       if(mirror)scratchHip.x*=-1;
     }
   }
 }
 function fk(m){
   const nodes=m.nodes;
   for(let i=0;i<nodes.length;i++){
     let n=nodes[i];n.local.compose(i===1?scratchHip:n.t,n.q,unitScale);
     if(n.parent<0)n.world.copy(n.local);else n.world.multiplyMatrices(nodes[n.parent].world,n.local)
   }
 }
 function aim(m,bone,next,target,strength,palm=0){
   const b=m.nodes[ids[bone]],end=m.nodes[ids[next]];
   s0.setFromMatrixPosition(b.world);
   if(palm)s1.set(palm*.078,-.016,0).applyMatrix4(end.world);
   else s1.setFromMatrixPosition(end.world);
   s1.sub(s0).normalize();
   s2.copy(target).sub(s0).normalize();q0.setFromUnitVectors(s1,s2);
   q1.setFromRotationMatrix(m.nodes[b.parent].world);q2.copy(q1).invert().multiply(q0).multiply(q1).multiply(b.q);
   b.q.slerp(q2,strength);fk(m);
 }
 // Solve a crouch directly against two shoe contacts. The pole points out of
 // the body, allowing the pelvis to drop between the knees as the toes roll.
 const legFrame=new M(),ankle=new V(),knee=new V(),pole=new V(),axis=new V();
 function plant(nodes,sign,load,wall=false){
   const end=suffix(sign),thigh=nodes[ids['Thigh'+end]],shin=nodes[ids['Shin'+end]];
   const foot=nodes[ids['Foot'+end]],toe=nodes[ids['Toe'+end]],height=nodes[1].t.y;
   const heel=(sign>0?.18:.82)*load,yaw=sign*(.13+.25*load);
   ankle.set(sign*(.147+.071*load),.045+.055*cos(heel)+.13*sin(heel),
             sign*(.042+.131*load)-.024*load).multiplyScalar(height);
   if(wall)ankle.set(sign*(.163+.104*load)*height,(.344+.422*load)*height,.47-.222*height);
   ankle.sub(s0.copy(thigh.t).applyQuaternion(nodes[1].q)).sub(scratchHip);
   const length=shin.t.length();
   pole.set(sign*(wall?.76+.69*load:.19+.61*load),0,1);
   axis.crossVectors(pole,ankle).normalize();
   knee.crossVectors(ankle,axis).normalize().multiplyScalar(
     Math.sqrt(Math.max(0,length*length-.25*ankle.lengthSq()))).addScaledVector(ankle,.5);
   ankle.sub(knee);
   s0.copy(knee).normalize().negate();
   q1.setFromRotationMatrix(legFrame.makeBasis(axis,s0,s1.crossVectors(axis,s0)));
   s0.copy(ankle).normalize().negate();
   q2.setFromRotationMatrix(legFrame.makeBasis(axis,s0,s1.crossVectors(axis,s0)));
   q3.setFromEuler(euler.set(wall?-.51:heel,wall?sign*.084:yaw,0,'YXZ'));
   thigh.q.copy(nodes[1].q).invert().multiply(q1);
   shin.q.copy(q1).invert().multiply(q2);
   foot.q.copy(q2).invert().multiply(q3);
   if(wall)toe.q.identity();
   else toe.q.copy(q3).invert().multiply(q0.setFromEuler(euler.set(0,yaw,0,'YXZ')));
 }
 function closeHand(nodes,sign,amount){
   const end=suffix(sign);
   for(let finger of ['Index','Middle','Ring','Pinky']){
     for(let i=1;i<=3;i++){
       const angle=i===2?1.45:i===1?1.11:.91;
       nodes[ids[finger+i+end]].q.slerp(q0.setFromEuler(euler.set(0,0,-sign*angle)),amount);
     }
   }
   nodes[ids['Thumb1'+end]].q.slerp(q0.setFromEuler(euler.set(.67,sign*.42,-sign*.19)),amount);
 }
 function solve(m,dt,a){
   const nodes=m.nodes,arena=inArena(),man=arena?arc.hero:null,menu=state==='ready'||p.prep>0;
   const battling=arena&&(arc.phase==='fight'||arc.phase==='clear'||arc.phase==='dead'||arc.phase==='final');
   const x=arena?man.x:p.x,y=arena?chapters[arc.ch].y:p.y-1,z=arena?man.z+chapters[arc.ch].z:p.z;
   const vel=arena?man.move*(runner?3.982:4.2):p.v;
   const wing=route?route.wings||0:!ground&&!rope&&p.spread&&p.clearance>4?1:0;
   const mirror=!!rope&&rope.s>0;
   const launched=elapsed-(route?.launch??-3),release=elapsed-(p.released??-3);
   const power=route?.releasePower||0,span=route?.flipDuration??(power>=.56?.79-.1*power:0);
   const trick=span>0&&!prefs.reducedMotion;
   const duration=trick?span:.48,side=route?.releaseSide||1;
   const pace=clamp((p.v-16)/48);
   stats.flip=-1;stats.tuck=0;
   const untilGround=p.vy<-5?p.clearance/-p.vy:Infinity;
   const size=nodes[1].t.y;
   let choice='Idle',motion='Idle',t=time;
   if(arena){
      if(battling){
        choice=man.act;
        if(man.act==='idle'&&man.move>.3)motion=choice='Run';
        if(man.act==='roll'){motion='Land';t=.12+.42*clamp(man.age/man.dur)}
      }else if(arc.phase==='talk'&&arc.lines[arc.line]?.[0]==='Hero')choice='talk';
   }else if(p.prep>0){
     choice='Takeoff';motion='Land';t=.08+.19*clamp(1-p.prep/.32);
   }else if(!menu){
     if(route?.water){choice='Swim'}
     else if(route?.perched){choice='Perch';motion='Land';t=.26}
     else if(route?.zip){choice='Zip';motion='Reach'}
     else if(rope){motion='Swing';choice=mirror?'Swing.L':'Swing.R';t=rope.age}
     else if(ground){
       if(elapsed-(p.landed??-2)<(p.v>.6?.22:.82)&&p.impact>.28){motion=choice='Land';t=elapsed-p.landed+.075}
       else if(p.v>.33)choice=motion='Run'
     }else if(route?.wall>.18){choice='Cling';motion='Run'}
     else if(wing>.03){choice=motion='Glide'}
     else if(route&&untilGround<.26){choice='Brace';motion='Land';t=.045}
     else if(route?.diving||!route&&p.vy<-29){choice=motion='Dive'}
     else if(release>=0&&release<duration&&(action==='Release'||release<.14)){choice='Release';motion='Fall'}
     else if(launched>=0&&launched<.86){choice='Leap';motion='Fall'}
     else if(p.vy>5&&elapsed-(p.jumpAt??-2)<.73){choice='Jump';motion='Run'}
     else choice=motion='Fall'
   }
   if(active!==m||choice!==action){
     // Fold the visible turn into the outgoing pose on interruption. A
     // change of detail level keeps the active trick on its original clock.
     if(choice!==action)display[1].premultiply(tumble);
     sourceHip.copy(hip);
     blendLen=choice==='Land'?(action==='Brace'?.085:.165):
       choice==='jab'||choice==='hurt'?.083:arena?.134:
       choice==='Idle'||choice==='Dive'?.255:choice==='Brace'?.235:
       choice==='Release'?(trick?.118:.147):choice==='Zip'?.136:
       rope?.167-.038*pace:choice==='Cling'?.135:.19;
     if(active!==m&&active)sourceHip.multiplyScalar(size/active.nodes[1].t.y);
     blend=active?0:blendLen;active=m;action=choice;phase=0;
   }
   // Advance by the remaining fraction of the easing curve. Each frame
   // starts from the last visible orientation, even if the target rotates
   // past 180 degrees while coming out of a flip.
   const prior=ease(blend/blendLen);
   phase+=dt;blend+=dt;tumble.identity();
   const k=ease(blend/blendLen),retain=prior>=1?0:(1-k)/(1-prior);
   if(motion==='Run'){
      runTime+=dt*(choice==='Cling'?1.46:choice==='Jump'?.5:vel/(runner?3.9816:4.2));
      t=choice==='Jump'?.11+phase*.45:runTime;
   }
   sample(m,motion,t,mirror);
   const rotate=(name,x=0,y=0,z=0)=>nodes[ids[name]].q.multiply(q0.setFromEuler(euler.set(x,y,z,'YXZ')));
   const pose=(name,x,y,z,amt=1)=>nodes[ids[name]].q.slerp(q0.setFromEuler(euler.set(x,y,z,'YXZ')),amt);
   const arm=(sign,lift,sweep,bend,twist,weight=1)=>{
     const end=suffix(sign);
     pose('Clavicle'+end,.0,-sign*.11*sweep,sign*.14*lift,weight);
     // Elevation precedes inward elbow rotation. Twist about the humerus
     // changes the palm orientation without moving the elbow joint.
     q1.setFromEuler(euler.set(-sweep,0,sign*lift,'XZY'));
     q1.multiply(q0.setFromEuler(euler.set(twist,0,0)));
     nodes[ids['UpperArm'+end]].q.slerp(q1,weight);
     pose('Forearm'+end,.0,-sign*bend,-sign*.054,weight);
     pose('Hand'+end,0,sign*.045,sign*.105,weight);
   };
   const leg=(sign,kick,bend,open,point=.53)=>{
     const end=suffix(sign);
     // Abduct in the thigh's plane of travel. A deep hip flexion should
     // never reverse the knee's lateral offset or cross the two shins.
     nodes[ids['Thigh'+end]].q.setFromEuler(euler.set(-kick,sign*.071,sign*open,'XZY'));
     pose('Shin'+end,bend,0,0);pose('Foot'+end,point,sign*.093,0);
     pose('Toe'+end,-.11*point,0,0);
   };
   // Frame of the loaded rig matches world +Y up and +Z forward. Ready screen faces the camera.
   turn=route&&!menu?mix(turn,route.reverse?PI:0,1-Math.exp(-dt*16)):0;
   let facing=arena?man.face:menu?PI+a.yaw+.28:turn;
   let tilt=menu||arena||ground?0:-p.bank*(motion==='Glide'?.77:.44),secondGrip=0;
   if(motion==='Land'&&!arena){
     const perched=choice==='Perch',starting=choice==='Takeoff';
     const hold=1-p.prep/.32,age=elapsed-(p.landed??-2);
     if(starting)facing*=ease(1-hold);
     const load=choice==='Brace'?.062+.117*ease(1-untilGround/.26):
       starting?(.24+.74*ease(hold/.79)-.25*ease((hold-.79)/.21)):
       perched?.955+.019*sin(time*2.44):
       (.56+.44*p.impact)*(.29+.71*ease(age/.145))*(1-ease((age-.185)/.63));
     tilt=0;
     scratchHip.set(.018-.036*load,.982-.531*load,-.01-.112*load).multiplyScalar(size);
     pose('Hips',.035+.455*load,-.075-.055*load,.062*load);
     pose('Spine',.035+.32*load,.07+.11*load,.04*load);
     pose('Chest',.024+.25*load,.09+.21*load,.21*load);
     pose('Neck',-.058-.46*load,-.065-.04*load,0);
     pose('Head',-.04-.41*load+.21*load*(starting?0:1-ease(age/.34)),
          -.08-.12*load+(perched?.22*sin(time*1.06):0),-.185*load);
     for(const sign of sides)plant(nodes,sign,load);
     arm(1,-.71,-.31,.33,.28,load);
     arm(-1,-1.29,1.01,.29,.55,load);
     if(starting)arm(-1,-.71,-.58,.61,.2,ease((hold-.58)/.39));
   }
   if(choice==='Leap'||choice==='Jump'){
     const leap=choice==='Leap',u=clamp((leap?launched:phase)/(leap?.86:.67));
     const spread=ease((u-.19)/.79),drive=sin(PI*u),push=ease(u/.31);
     scratchHip.set(.046*drive,1.015+.124*drive,-.05*push).multiplyScalar(size);
     pose('Hips',leap?.39+.58*spread:.23+.18*spread,.48-.58*spread,-.25*drive);
     pose('Spine',-.07-.11*drive,-.21+.18*spread,.07);
     pose('Chest',-.047,-.39+.53*spread,.15*drive);
     pose('Neck',-.17-.29*spread,.1,0);pose('Head',-.11-.17*spread,.09,-.09);
     arm(-1,.98-.78*spread,-1.09+.92*spread,.24+.17*spread,-.31);
     arm(1,-.73+.66*spread,-.94+.61*spread,.61-.28*spread,.26);
     leg(1,1.51+.38*drive-.9*spread,1.8+.36*drive-.43*spread,.36+.21*drive,.36+.14*spread);
     leg(-1,-.41+.54*spread,.21+.28*drive,.16+.21*spread,.72);
   }
   if(motion==='Swing'){
     const hand=mirror?1:-1,age=rope.age;
     const ax=rope.x-x,az=rope.z-z,ay=rope.y-p.y;
     const ahead=az/Math.max(1,Math.hypot(ax,ay,az));
     const pump=ease((.72-ahead)/1.09),pull=ease((age-.018)/(.33-.087*pace));
     const rise=ease((p.vy+3)/23),fall=ease((-p.vy-13)/42);
     const snap=pull*ease((pump+.21*rise-.57)/.51),tension=clamp(rope.tension||0);
     const take=route?(chain%3):0,coil=take===1?1:take===0?.45:.16;
     // One heel trails the initial catch. Compress on the way down, drive
     // the other thigh past the pelvis and extend the foot on the upswing.
     const load=pull*(1-.75*snap),cross=take===2?ease((pump-.26)/.61)*pull:0;
     const tuck=pull*(1-snap),hang=.043*sin(age*6.3);
     const trail=-.29+coil*1.35*tuck+.61*pump-.15*fall+hang;
     const lead=.65+1.22*pull+.12*load-.4*snap;
     const back=.49+.57*fall+1.35*tuck*coil-.21*snap;
     const front=1.28+1.04*pull-1.67*snap;
     stats.tuck=load;
     scratchHip.set(-hand*.048*load,1.06+.067*load-.044*tension,-.044*pull).multiplyScalar(size);
     pose('Hips',.067+.96*ahead-.29*snap-.16*load,hand*(.53-.94*pump+.24*cross),hand*(.17-.44*load));
     pose('Spine',-.2+.28*load+.28*coil*tuck+.18*snap,-hand*.21,-hand*.12);
     pose('Chest',-.086+.19*snap+.13*tuck,-hand*(.28+.26*pull-.29*cross),hand*.16);
     pose('Neck',-.15-.18*ahead+.23*snap-.17*load,hand*.19,-hand*.07);
     pose('Head',-.1-.18*ahead+.23*snap-.11*tuck,hand*(.14+.32*pump),0);
     leg(hand,mix(trail,lead,cross),mix(back,front,cross),.19+.15*tuck+.17*cross,.61-.24*cross);
     leg(-hand,mix(lead,trail,cross),mix(front,back,cross),.34+.19*load-.13*cross,.25+.22*snap+.38*cross);
     arm(hand,1.08,-.46,.31-.21*tension+.12*snap,-.12);
     closeHand(nodes,hand,ease(age/.086));
     arm(-hand,-.23-.52*pump,-.93+.31*tuck+.29*snap,.32+.59*pump,.26);
     secondGrip=ease((age-.13)/.239)*(1-ease((age-.68)/.33))*(1-snap)*(take===2?.03:1);
     if(secondGrip>0){
       for(let i=0;i<4;i++)relaxed[i].copy(nodes[ids[freeArm[i]+suffix(-hand)]].q);
       arm(-hand,.85,-.62,.57,-.26);
       closeHand(nodes,-hand,secondGrip);
     }
   }
   if(choice==='Zip'){
     const r=route,target=r.zip.target;
     if(target){
       const dx=target.x-r.x,dz=target.z-r.z;
       out.set(dx*cos(r.theta)-dz*sin(r.theta),target.y-y,dx*sin(r.theta)+dz*cos(r.theta));
     }else out.set(0,12,19);
     const pull=ease(phase/.33),pitch=Math.atan2(Math.hypot(out.x,out.z),out.y-1);
     facing=Math.atan2(out.x,out.z);
     scratchHip.set(0,1.03,-.046).multiplyScalar(size);
     pose('Hips',pitch-.27+.19*pull,.09,-.12);pose('Spine',.12,-.09,0);
     pose('Chest',-.09,0,.095);pose('Neck',-.39,0,0);pose('Head',-.29,0,0);
     leg(-1,.02,.53-.35*pull,.16,.86);leg(1,1.1-.74*pull,1.48-.69*pull,.33,.63);
     for(const sign of sides){arm(sign,1.24,-.25,.19,-.3);closeHand(nodes,sign,1)}
   }
   if(choice==='Release'){
     const u=clamp(release/duration),kind=route?.releaseSpin||0;
     const wind=sin(PI*u),open=ease((u-.61)/.37);
     const draw=ease((u-.078)/.244),fold=trick?draw*(1-ease((u-.56)/.31)):0;
     const lag=trick?ease((u-.141)/.239)*(1-ease((u-.634)/.29)):0;
     const kick=trick?ease((u-.565)/.195)*(1-ease((u-.756)/.244)):0;
     const yaw=side*(.57-.86*open-.42*fold);
     stats.tuck=fold;
     if(trick){
       stats.flip=u;
       // Accelerate as the heels come in and slow again on the kick-out.
       // Positive local X tips the crown toward the direction of travel.
       if(kind===0)s0.set(1,side*.09,side*.15);
       else if(kind===1)s0.set(.45,side,.29*side);
       else s0.set(.38,side*.2,side);
       const spin=clamp((u-.071)/.852);
       tumble.setFromAxisAngle(s0.normalize(),2*PI*(.83*ease(spin)+.17*spin));
     }
     // Orbit the hips under the rib cage to keep the centre of the tucked
     // figure travelling on the ballistic path, not bobbing round the waist.
     s0.set(0,.118*fold,.15*fold);
     scratchHip.set(.037*side*wind,1.048+.034*wind,-.039*fold)
       .sub(s1.copy(s0).applyQuaternion(tumble)).add(s0).multiplyScalar(size);
     pose('Hips',-.41+.92*open+.69*fold,yaw,-side*(.29*wind-.21*fold));
     pose('Spine',-.13+.414*fold,-side*(.18-.15*fold),side*.087);
     pose('Chest',-.08+.38*fold,side*(-.29+.53*open+.26*fold),side*(.092-.088*fold));
     pose('Neck',.14+.19*fold-.42*open,.074*side,0);
     pose('Head',.064+.27*fold-.31*open,.081*side,0);
     // Former line hand streams above the shoulder first, then both hands
     // sweep outside the knees. The opposite palm leads the next reach.
     arm(side,.94-1.46*draw+.66*open-.5*fold,-.74+1.02*fold+.44*open,.27+.52*fold,-.16+.35*fold);
     arm(-side,-.58+1.27*open-.45*fold,-.84+1.13*fold+.36*open,.38+.49*fold,.29);
     closeHand(nodes,side,clamp(.88-ease(u/.18)+.52*fold));
     closeHand(nodes,-side,.37*fold);
     leg(-side,1.47+.61*fold-.38*open,1.24+1.16*fold-1.07*kick+.42*open,.39-.106*fold+.09*kick,.39-.19*fold);
     leg(side,.03+1.93*lag-.22*open,.42+1.96*lag+.21*open,.21+.063*lag+.11*open,.63-.36*lag);
   }
   if(choice==='Fall'){
     const drop=clamp((7-p.vy)/31),drift=sin(time*3.65),trail=sin(time*3.65-1.12);
     const tower=route?.launch===0&&!prefs.reducedMotion&&release>launched;
     const roll=tower?ease((launched-.98)/.61)*(1-ease((launched-1.71)/.62)):0;
     const reach=ease((-p.vy-32)/23),float=1-drop;
     stats.tuck=roll;
     scratchHip.set(.047*trail,1.07+.033*drift,0).multiplyScalar(size);
     pose('Hips',.42+.96*drop+.08*trail,-.39+.18*drift+.42*roll,.14+.13*trail-.76*roll);
     pose('Spine',-.073-.12*drop+.34*roll,.19,-.11);
     pose('Chest',-.063-.07*trail+.21*roll,.24+.12*roll,.09*drift);
     pose('Neck',-.19-.25*drop,-.084,0);pose('Head',-.15-.13*drop,-.13,-.093);
     arm(-1,.39+.21*drift-.88*roll,-.27+.21*roll,.31+.15*trail+.34*roll,-.17);
     arm(1,-.18-.14*trail+.74*reach,-.39,.49-.13*drift+.46*roll,.23);
     leg(-1,1.11-.83*drop+.16*trail+1.49*roll,1.69-.98*drop+.16*drift+1.43*roll,.39+.14*roll,.45);
     leg(1,-.11+.12*drift+.74*roll,.37+.12*trail+1.17*roll,.27+.07*float,.68-.31*roll);
   }
   if(choice==='Swim'){
     const u=route.stroke,drive=route.swimSpeed,roll=sin(u)*drive;
     const dip=.13*Math.exp(-6*(elapsed-route.splashAt));
     scratchHip.set(.032*roll,-.505+.34*drive+.033*cos(2*u)-dip,-.26*drive);
     pose('Hips',.13+1.13*drive,.04*roll,.18*roll);
     pose('Spine',-.08*drive,0,.09*roll);
     pose('Chest',-.1*drive,0,.13*roll);
     pose('Neck',-.39*drive,-.24*roll,0);
     pose('Head',-.38*drive-.05,.32*Math.max(0,roll),0);
     for(const sign of sides){
       const a=-u+(sign>0?PI:0),beat=sign*sin(u*3);
       // Scull while treading. Roll one shoulder out for the recovery stroke.
       arm(sign,-.54+.15*sin(2*a),.45*cos(a),.92,0);
       arm(sign,1.18+.22*cos(a),a,.29+.85*Math.max(0,sin(a)),.14,drive);
       leg(sign,.48*(1-drive)+.14*beat,.09+.53*(1-drive)+.11*Math.max(0,-beat),.24-.14*drive,.68);
     }
     tilt=0;
   }
   if(choice==='Dive'){
     const steep=clamp((-p.vy-4)/43),wave=sin(5*time);
     scratchHip.set(.01*wave,1.06,0).multiplyScalar(size);
     pose('Hips',2.24+.53*steep,.085,-.19+.08*wave);
     pose('Spine',-.09,.16,.02);pose('Chest',-.061,-.13,.11);
     pose('Neck',-.29,-.08,.04);pose('Head',-.19,-.03,0);
     arm(-1,-1.14,-.49,.18,.2);arm(1,-.88+.08*wave,-.66,.21,.31);
     leg(-1,.13,.49-.25*steep,.19,.85);leg(1,-.074,.14,.09,.94);
   }
   if(choice==='Glide')rotate('Hips',-.52*clamp(Math.atan2(p.vy,p.v)+.15,-.53,.6));
   if(choice==='Cling'){
     facing=Math.atan2(-(route.wallX||0),-(route.wallZ??1))-route.theta;
     const step=sin(8*runTime);
     scratchHip.set(-.036*step,1.03,-.116).multiplyScalar(size);
     pose('Hips',.079,.18*step,-.057*step);
     pose('Spine',.14,-.17*step,.055*step);pose('Chest',.093,-.093*step,.041*step);
     pose('Neck',-.48,0,0);pose('Head',-.29,0,.05*step);
     for(const sign of sides){
       const stepUp=(1+sign*step)*.5;
       arm(sign,-.3+.75*stepUp,-.29,.75+.68*(1-stepUp),0);
       plant(nodes,sign,1-stepUp,true);
     }
   }
   if(!menu&&!arena){rotate('Head',-.1*clamp((p.vy||0)/20,-1,1),.24*(p.steer||0));rotate('Chest',0,.11*(p.steer||0))}
   if(choice==='talk'){rotate('Head',.061*sin(arc.phaseTime*8),.04*cos(time));rotate('Forearm.L',0,-.31-.2*sin(arc.phaseTime*4))}
   if(!arena&&!menu&&route&&elapsed-p.vehicleAt<.46){
     const recoil=sin(PI*clamp((elapsed-p.vehicleAt)/.46));
     const strength=p.vehicleHit==='impact'?1:p.vehicleHit==='roof'?.58:.36;
     rotate('Chest',strength*recoil*.28,-strength*.29*recoil,.28*strength*recoil);
     rotate('Head',-.22*recoil,.23*recoil);rotate('UpperArm.R',0,.22*recoil,-.6*recoil*strength);
   }
   if(battling){
     const u=clamp(man.age/man.dur),strike=man.act==='jab',kick=strike&&man.kind===3,side=man.kind===1?1:-1;
     const impact=strike?Math.pow(sin(PI*clamp((u-.11)/.59)),1.5):0,wind=strike?sin(PI*clamp(u/.2)):0;
     const wave=man.act==='pulse'?sin(PI*u):0;
     const dodge=man.act==='roll'?sin(PI*u):0,damage=man.act==='hurt'?sin(PI*u):0;
     const down=man.act==='down'?clamp(man.age/.52):0;
     let target=nearest(man);
     if(motion==='Run'&&man.act==='idle'){
       let [mx,mz]=movement();if(mx||mz){facing=Math.atan2(mx,mz);if(target)rotate('Head',0,clamp(Math.atan2(sin(man.face-facing),cos(man.face-facing)),-.57,.57))}
     }
     scratchHip.y+=Math.max(0,man.lift||0)+.17*wave-.05*wind-.78*down;
     rotate('Hips',.025-.5*damage-1.38*down,-.14*side*wind+.27*impact*side,-.36*dodge);
     rotate('Chest',.106+.18*impact-.26*damage,-.28+side*(.34*wind-.48*impact),-.15*damage);
     rotate('Head',-.17,.22);
     if(man.jump){
       const lift=clamp(man.lift/.52);
       rotate('Thigh.R',-.95*lift);rotate('Shin.R',1.37*lift);
       rotate('Thigh.L',-.49*lift);rotate('Shin.L',.78*lift);
       rotate('Chest',.19*lift);
     }
     if(kick){
       rotate('Hips',-.35*impact,0,.27*impact);
       pose('Thigh.L',-1.64,0,.16,impact);pose('Shin.L',.16,0,0,impact);
       pose('Foot.L',.59,0,0,impact);scratchHip.y+=.21*impact;
       if(!man.riposte){let v=clamp((u-.44)/.56);facing+=PI*2*v*v*(3-2*v)}
     }
     for(const sign of [-1,1]){
       const s=sign>0?'.L':'.R',hit=side===sign&&!kick?impact:0;
       const guard=motion==='Run'?.43:1-.66*damage;
       pose('UpperArm'+s,-.06,-sign*(1.35-.45*wind),sign*(-.85-.075*sign-.16*wind),guard);
       pose('Forearm'+s,-.03,-sign*2.21,sign*(1.04-.06*sign),guard);
       if(hit>0){pose('UpperArm'+s,0,-sign*1.58,sign*(man.kind===2?.49:.04),hit);pose('Forearm'+s,0,-sign*.085,0,hit)}
       if(wave||kick){pose('UpperArm'+s,0,-sign*.22,sign*.02,Math.max(impact,wave));pose('Forearm'+s,0,-sign*.09,0,Math.max(impact,wave))}
       for(const d of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++)pose(d+i+s,0,0,-sign*(i===2?1.49:1.02),1-wave);
     }
   }
   nodes[0].q.setFromEuler(euler.set(0,facing,tilt,'YXZ'));
   if(motion==='Swing'){
     out.set(rope.x-x,rope.y-y,rope.z-z);
     const lead=mirror?'.L':'.R',free=mirror?'.R':'.L';
     fk(m);
     // An overhead line needs the elbow slightly outside the hood.
     const span=out.length();
     const guide=(mirror?1:-1)*.236*ease((.407-Math.abs(out.x)/Math.max(1,span))/.33)*span;
     out.x+=guide;
     aim(m,'UpperArm'+lead,'Hand'+lead,out,1);
     out.x-=guide;
     aim(m,'Forearm'+lead,'Hand'+lead,out,.63);
     if(secondGrip>0){
       // Intersect the strand with the free hand's reach sphere. Blend the
       // solved arm with its relaxed pose to avoid flipping the elbow pole.
       s0.set((mirror?1:-1)*.078,-.016,0).applyMatrix4(nodes[ids['Hand'+lead]].world);
       out.sub(s0).normalize();
       s1.setFromMatrixPosition(nodes[ids['UpperArm'+free]].world).sub(s0);
       const along=-s1.dot(out),reach=.604*size;
       const gap=along-Math.sqrt(Math.max(0,reach*reach-s1.lengthSq()+along*along));
       out.multiplyScalar(-clamp(gap,.105,.44)).add(s0);
       // Fade back to one hand if reaching across for a second grip
       // would take the forearm through the face.
       s0.setFromMatrixPosition(nodes[ids['UpperArm'+free]].world);
       s1.copy(out).sub(s0);
       s2.set(0,.10*size,-.009*size).applyMatrix4(nodes[ids.Head].world).sub(s0);
       s2.addScaledVector(s1,-clamp(s2.dot(s1)/Math.max(.00001,s1.lengthSq())));
       secondGrip*=ease((s2.length()/size-.234)/.073);
       aim(m,'UpperArm'+free,'Hand'+free,out,1,mirror?-1:1);
       for(let i=0;i<4;i++){
         const joint=nodes[ids[freeArm[i]+free]].q;
         if(i!==1){joint.slerp(relaxed[i],1-secondGrip);continue}
         // Guide the upper arm forward through the reach. A direct slerp
         // can switch directions when these poses are 180 degrees apart.
         q0.setFromEuler(euler.set(0,mirror?1.18:-1.18,0,'YXZ'));
         q1.copy(relaxed[i]).slerp(q0,secondGrip);
         q2.copy(q0).slerp(joint,secondGrip);
         joint.copy(q1).slerp(q2,secondGrip);
       }
     }
   }else if(choice==='Cling'){
     fk(m);
     for(const sign of sides){
       const end=suffix(sign),reach=(1+sign*sin(8*runTime))*.5;
       const fore=nodes[ids['Forearm'+end]],palm=nodes[ids['Hand'+end]];
       out.set(sign*.282*size,(1.365+.428*reach)*size,.47-.043*size).applyQuaternion(nodes[0].q);
       const len=s0.setFromMatrixPosition(nodes[ids['UpperArm'+end]].world).distanceTo(out);
       const a=fore.t.length(),b=palm.t.length();
       const curl=Math.acos(clamp((len*len-a*a-b*b)/(2*a*b),-.96,.999));
       pose('Forearm'+end,0,-sign*curl,0);fk(m);
       aim(m,'UpperArm'+end,'Hand'+end,out,1);
       q0.setFromEuler(euler.set(0,-sign*PI/2,sign*PI/2,'YXZ'));
       palm.q.setFromRotationMatrix(fore.world).invert().multiply(nodes[0].q).multiply(q0);
       for(const digit of ['Thumb','Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++)nodes[ids[digit+i+end]].q.identity();
     }
   }else if(choice==='Zip'){
     fk(m);
     for(const sign of sides){
       const end=suffix(sign);
       aim(m,'UpperArm'+end,'Hand'+end,out,1);
       aim(m,'Forearm'+end,'Hand'+end,out,.47);
     }
   }
   scratchHip.lerp(sourceHip,1-k);hip.copy(scratchHip);
   for(let j=0;j<52;j++){nodes[j].q.slerp(display[j],retain);display[j].copy(nodes[j].q)}
   nodes[1].q.premultiply(tumble);
   fk(m);
   showWing=wing;
   for(let j=0;j<52;j++)nodes[j].local.multiplyMatrices(nodes[j].world,nodes[j].inverse).toArray(paletteArray,j*16);
   clearPose(m,dt);
   for(let j=0;j<2;j++){
     let sign=j?1:-1,suffix=j?'.L':'.R';
     tips[j].set(showWing>.03?-sign*.07:sign*.078,-.016,0).applyMatrix4(nodes[ids['Hand'+suffix]].world);
     if(rope&&j===+mirror)stats.hand=tips[j];
   }
   stats.clip=choice;stats.wing=showWing;stats.id=m.id;stats.x=x;stats.y=y;stats.z=z;stats.draws=0;
   stats.shadow=ground||menu||arena||choice==='Perch';
 }
 function draw(a,dt){
    const idx=runner+(tier===0?2:0);
    if(!models[idx]&&!pending[idx]&&performance.now()>(stats.retryAt||0)){
      ensure(idx).catch(()=>{stats.retryAt=performance.now()+30000})
    }
    let m=models[idx]||models[runner]||models[runner+2];if(!m)return;
    solve(m,Math.max(0,dt),a);
    const prog=shaderSkin;
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,bonesTex);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,64,gl.RGBA,gl.FLOAT,paletteArray);
    gl.uniform1i(loc(prog,'bones'),6);gl.uniform1i(loc(prog,'albedo'),0);gl.uniform1i(loc(prog,'grain'),5);
    uf(prog,'delta',stats.x-a.x,stats.y-a.y,stats.z-a.z);uf(prog,'angle',sin(a.yaw),cos(a.yaw));
    uf(prog,'cam',w/h,a.f,a.pitch,a.roll);uf(prog,'theme',theme);
    uf(prog,'flash',inArena()?clamp(arc.hero.glow*6):0);
    uf(prog,'paint',prefs.paint?1:0);
    const sunYaw=.36-(route?.theta||0);
    uf(prog,'sun',sin(sunYaw),theme===1?1.19:.57,cos(sunYaw));
    uf(prog,'flex',sin(time*14)*.012*clamp(p.v/37));
    const sizes=[3,3,2,4,4,3,4];
    for(let pass=stats.shadow?1:0;pass>=0;pass--){
      uf(prog,'shadow',pass);
      for(let mesh of m.meshes){
        if(mesh.wing&&(pass||showWing<.005))continue;
        if(mesh.wing){gl.enable(gl.BLEND);gl.depthMask(false)}
        uf(prog,'deploy',mesh.wing?showWing:0);
        for(let i=0;i<locs.length;i++){
          let b=mesh.buffers[i],attr=locs[i];
          if(!b){gl.disableVertexAttribArray(attr);gl.vertexAttrib4f(attr,0,0,0,1);continue}
          gl.enableVertexAttribArray(attr);gl.bindBuffer(gl.ARRAY_BUFFER,b);
          gl.vertexAttribPointer(attr,sizes[i],i===3?gl.UNSIGNED_BYTE:gl.FLOAT,false,0,0)
        }
        gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,mesh.grain);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mesh.map);
        gl.uniform4fv(loc(prog,'tint'),mesh.color);gl.uniform4fv(loc(prog,'properties'),mesh.properties);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.index);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);stats.draws++;meter.calls++;meter.tri+=mesh.count/3;
        if(mesh.wing){gl.depthMask(true);gl.disable(gl.BLEND)}
      }
    }
    for(let i of locs)gl.disableVertexAttribArray(i);
 }
 function reset(){active=null;action='';runTime=turn=0;showWing=0;stats.hand=null;tumble.identity();offset.set(0,0,0)}
 return {boot,draw,tips,stats,reset,current,ensure}
})();
