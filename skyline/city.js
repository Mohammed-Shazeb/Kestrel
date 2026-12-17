// Share the game's depth and colour targets, keeping traffic, art, ropes and skinned actors in the same projection.
let skylinePass;
function drawSkyline(a){
 
 if(!skylinePass)skylinePass=buildSkyline(SkylineThree);
 skylinePass(a)
}
function buildSkyline(T){
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false});
 renderer.autoClear=false;renderer.sortObjects=false;
 const scene=new T.Scene(),camera=new T.Camera();
 const target=new T.WebGLRenderTarget(canvas.width,canvas.height);
 const height=new Uint8Array(2048*2048),groups=new Map();
 const uniforms={repeatZone:{value:0},clockSeconds:{value:0},eye:{value:new T.Vector3()},lens:{value:new T.Vector4()},ang:{value:new T.Vector2()},mode:{value:0},blocksMap:{value:null},quality:{value:1}};
 const shader=new T.ShaderMaterial({uniforms,side:T.DoubleSide,depthFunc:skylineClip?T.GreaterDepth:T.LessDepth,
 vertexShader:`
 attribute vec4 desc;
 varying vec3 P,N,S,L;
 varying vec4 D;
 uniform vec3 eye;uniform vec4 lens;uniform vec2 ang;
 void main(){
  P=(instanceMatrix*vec4(position,1.)).xyz;
  P.z+=modelMatrix[3].z;
  N=normal;S=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  L=(position+.5)*S;D=desc;
  vec3 q=P-eye;vec2 r=mat2(ang.y,ang.x,-ang.x,ang.y)*q.xz;
  float z=r.y*cos(lens.z)-q.y*sin(lens.z);
  vec2 u=vec2(r.x,q.y*cos(lens.z)+r.y*sin(lens.z));
  u=mat2(cos(lens.w),sin(lens.w),-sin(lens.w),cos(lens.w))*u;
  gl_Position=vec4(u*vec2(2.*lens.y/lens.x,2.*lens.y),z*1.00025-.18,z);
 }`,
 fragmentShader:`
 varying vec3 P,N,S,L;
 varying vec4 D;
 uniform vec3 eye;uniform float mode,quality,clockSeconds,repeatZone;uniform sampler2D blocksMap;
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float rect(vec2 uv,vec2 halfsize,vec2 aa){
  vec2 s=1.-smoothstep(halfsize-aa,halfsize+aa,abs(uv-.5));return s.x*s.y;
 }
 float city(vec2 p){if(repeatZone>0.)p.y=mod(p.y,repeatZone);return texture2D(blocksMap,p/5632.+.5).r*320.;}
 void main(){
  bool night=mode==1.,gold=mode==2.;
  vec3 sun=normalize(gold?vec3(.3764,.36,1.):vec3(.54,.92,-.49));
  float ds=length(eye-P),light=max(0.,dot(N,sun));
  vec3 V=normalize(eye-P),R=reflect(-V,N);
  float kind=D.x,seed=D.y,style=D.z;
  vec3 haze=night?vec3(.075,.106,.21):gold?vec3(.932,.492,.576):vec3(.72,.805,.885);
  vec3 sky=night?vec3(.028,.057,.144):gold?vec3(.39,.32,.62):vec3(.22,.49,.76);
  vec3 warm=gold?vec3(1.57,.79,.39):vec3(1.1,1.01,.86);
  float lit=1.;
  if(!night&&light>.01&&ds<550.){
    for(int i=0;i<8;i++){
      float n=float(i)+1.,t=3.+n*n*2.84;
      float hit=city(P.xz+sun.xz*t);
      lit=min(lit,smoothstep(-2.5,3.,P.y+sun.y*t-hit));
    }
  }
  if(!night&&!gold&&kind<.5){
    // Slight warm reflection from the pavement at lower levels.
    haze=mix(vec3(.847,.805,.765),haze,smoothstep(2.,104.,P.y));
  }
  float air=smoothstep(0.,130.,P.y);
  vec3 irradiance=night?vec3(.225,.285,.45):mix(vec3(.46,.54,.69),vec3(.71,.78,.9),air)*(gold?.72:.88)+warm*lit*light*.73;
  if(gold){
    vec3 ambient=mix(vec3(.364,.362,.695),vec3(.642,.526,.812),air);
    irradiance=ambient+warm*lit*light*.89;
  }
  float side=abs(N.x);float x=mix(L.x,L.z,side),width=mix(S.x,S.z,side);
  vec2 xy=vec2(x,L.y);
  vec3 wall=style<.5?vec3(.122,.185,.234):style<1.5?vec3(.55,.265,.19):style<2.5?vec3(.795,.726,.596):style<3.5?vec3(.26,.32,.39):style<4.5?vec3(.415,.216,.179):vec3(.57,.611,.62);
  wall*=.82+.29*seed;
  if(style==2.)wall=mix(wall,vec3(.76,.79,.834),seed*.61);
  if(style==4.)wall=mix(wall,vec3(.405,.316,.274),fract(seed*13.));
  vec3 c=wall*irradiance;
  if(kind<.5&&abs(N.y)<.1){
    bool glass=style<.5||abs(style-3.)<.4;
    bool brick=style==1.||style==4.;
    float bays=max(2.,floor(width/(glass?2.56:3.57)+.5));
    vec2 dims=vec2(bays,D.w);
    vec2 grid=xy*dims/vec2(width,S.y);
    vec2 uv=fract(grid),id=floor(grid)+seed*157.;
    vec2 aa=clamp(fwidth(grid)*.65,.001,.34);
    float room=hash(id),row=hash(vec2(id.y,seed)),pane=hash(id+5.14);
    vec2 sz=glass?vec2(.481,.415):vec2(style==2.?.325:.307,.348);
    float frameMask=rect(uv,sz+.034,aa),glassMask=rect(uv,sz,aa);
    float inset=rect(uv,sz+.071,aa);
    c*=.94+.105*hash(floor(grid));
    if(brick&&ds<195.){
      vec2 brickUV=xy*vec2(2.42,6.1);brickUV.x+=.5*mod(floor(brickUV.y),2.);
      float grout=rect(fract(brickUV),vec2(.483,.45),min(vec2(.46),fwidth(brickUV)));
      c*=mix(1.,.92+.18*hash(floor(brickUV))+.41*(1.-grout),1.-smoothstep(55.,185.,ds));
    }
    if(!glass){
     float belt=mod(floor(grid.y),6.);
     c*=.88+.12*smoothstep(.0,.09,min(uv.x,1.-uv.x));
     if(belt==0.)c*=.72+.28*smoothstep(.01,.28,uv.y);
     c*=.86+.14*smoothstep(.0,.20,1.-uv.y);
    }
    float top=1.-smoothstep(.025,.12,uv.y);
    c*=1.-.23*top;
    c=mix(c,c*.64,inset);
    c=mix(c,vec3(.056,.07,.082)*irradiance,frameMask);
    /* windows.glsl */
    float bar=1.-smoothstep(.009,.009+aa.x,abs(uv.x-.5));
    float joint=1.-smoothstep(.011,.011+aa.y,abs(uv.y-.64));
    windowColor*=1.-.69*max(bar,joint)*(1.-smoothstep(96.,320.,ds));
    windowColor*=.77+.23*smoothstep(.09,.27,1.-uv.y);
    c=mix(c,windowColor,glassMask);
    float ledge=rect(vec2(uv.x,uv.y+.38),vec2(sz.x+.06,.024),aa);
    if(!glass)c=mix(c,wall*irradiance*1.35,ledge);
    c*=.82+.18*smoothstep(0.,.53,min(width-x,x));
  }else if(kind>.5){
    if(kind<1.5)c*=1.22;
    else if(kind<2.5)c=vec3(.125,.155,.19)*irradiance;
    else if(kind<3.5)c=vec3(.57,.59,.61)*irradiance;
    else if(kind<4.5)c=vec3(.82,.68,.49)*irradiance;
    /* surfaces.glsl */
  }
  if(night){
    // Street lamps wash lower masonry. A few towers light their parapets.
    float identity=hash(vec2(seed,41.));
    float wash=exp(-max(P.y-3.,0.)*.148);
    c+=mix(vec3(.16,.065,.022),vec3(.036,.078,.14),identity)*wash;
    if(kind<.5&&abs(N.y)<.1&&S.y>46.&&identity>.54){
      float below=S.y-L.y;
      vec3 crown=identity>.93?vec3(.95,.13,.075):identity>.78?vec3(.18,.49,.92):vec3(.91,.57,.25);
      float shafts=pow(.5+.5*cos(6.283*xy.x*floor(width/5.)/width),3.);
      c+=crown*exp(-below*.34)*(.115+.44*shafts);
    }
  }
  if(gold){
    float horizon=pow(max(0.,dot(-V,sun)),5.);
    float soft=1.-exp(-ds*.0041);
    c+=vec3(.368,.112,.054)*soft*horizon;
    c+=vec3(.023,.01,.058)*(.66+.34*air);
    c+=vec3(.38,.13,.03)*lit*light*pow(1.-max(0.,dot(N,V)),2.);
  }
  if(!night&&!gold){
    float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);
    c+=vec3(.185,.143,.082)*rim*light*lit;
    c+=vec3(.017,.015,.011)*(1.-air);
  }
  float mist=1.-exp(-max(ds-42.,0.)*(night?.00121:gold?.00152:.00138));
  gl_FragColor=vec4(mix(c,haze,mist),1.);
 }`});
 const prototype=new T.BoxGeometry(1,1,1);
 let repeatable=false;
 const store=(x,z)=>{const gx=Math.floor(x/140),gz=Math.floor(z/140),key=gx+gz*100+(repeatable?10000:0);
  if(!groups.has(key))groups.set(key,{repeatable,x:gx*140+70,z:gz*140+70,body:[],spec:[],trim:null});
  return groups.get(key)
 };
 function structure(x,z,w,d,h,base=0,roof=true,pass=false){
  if(h<=base+.75||w<=1||d<=1)return;
  const g=store(x,z),seed=Math.abs(Math.sin(x*95.1+z*69.29)*8411)%1;
  const residential=h<52&&(z>1450||z< -1320);
  const waterfront=h>68&&((x>1630&&z<1440)||(x< -1730&&z> -680&&z<450));
  const style=residential?[1,4,4,2,1,5][Math.floor(seed*6)]:waterfront?[0,3,5,3][Math.floor(seed*4)]:h>155?[0,2,3,5][Math.floor(seed*4)]:h<48?[4,1,2,4][Math.floor(seed*4)]:Math.floor(seed*6);
  const glass=style===0||style===3, levels=Math.max(1,Math.round((h-base)/(glass?3.95:3.52)));
  const add=(list,X,Y,Z,W,H,B,kind)=>list&&list.push([X,Y,Z,W,H,B,kind,seed,style,levels]);
  const detail=(...args)=>add(g.trim,...args),body=(...args)=>add(g.body,...args);
  if(!pass){
  g.spec.push([x,z,w,d,h,base,roof]);
  for(let j=Math.ceil((z-d)/2.75+1023.5);j<=(z+d)/2.75+1023.5;j++)for(let i=Math.ceil((x-w)/2.75+1023.5);i<=(x+w)/2.75+1023.5;i++){
    const at=j*2048+i;height[at]=Math.max(height[at],Math.min(255,Math.round(h*255/320)))
  }
  }
  const a=h-base;
  body(x,base+a*.5,z,w*2+.29,a,d*2+.29,0);
  body(x,h-.33,z,w*2+.77,.53,d*2+.77,glass?2:1);
  body(x,h-.85,z,w*2+.5,.24,d*2+.5,2);
  /* roof.js */
  if(!pass)return;
  const thick=style===2?.47:glass?.092:.23;
  for(let sign of [-1,1]){
    for(let axis=0;axis<2;axis++){
      const span=axis?d:w,inset=axis?w:d,cols=Math.max(2,Math.round((span*2+.29)/(glass?2.56:3.57)));
      const band=(u,y,v,ww,hh,dep,kind)=>detail(x+(axis?sign*(inset+v):u),y,z+(axis?u:sign*(inset+v)),axis?dep:ww,hh,axis?ww:dep,kind);
      for(let j=0;j<=cols;j++){
        if(!glass&&j%2&&j!==cols&&style!==2)continue;
        // Stop the pier just below the cornice so its cap never shares the roof plane.
        band((j/cols-.5)*(span*2+.29),base+a*.5-.066,.175,thick,a-.132,.21,glass?3:1)
      }
      for(let f=1;f<levels;f+=glass?4:5)band(0,base+f*a/levels,.19,span*2+.4,.24,.35,style===2?4:2);
      if(style===2||style===5){
        for(let f=0;f<3;f++)band(0,h-1.1-f*.6,.19+f*.085,span*2+.58,.26,.3,4);
        for(let j=1;j<cols;j+=2){
          let px=(j/cols-.5)*(span*2+.29);
          band(px,h-a*.122,.4,.21,a*.23,.25,4);
          band(px,h-.65,.435,.45,.36,.28,6)
        }
      }
      if(glass&&style===3){
        for(let j=1;j<cols;j+=3)band((j/cols-.5)*(span*2+.29),base+a*.5,.26,.21,a,.42,2)
      }
      if(!glass&&base<=5.45&&h<99&&span>9&&seed>.36&&sign===1&&axis===1){
        for(let f=1;f<Math.min(levels,11);f++){
          const y=base+f*a/levels;
          band(0,y,.63,4.56,.14,1.14,2);band(0,y+.98,1.14,4.56,.075,.09,2);
          for(let j=-2;j<=2;j++)band(j,y+.48,1.14,.07,1,.075,2);
          for(let j=0;j<10;j++)band((f%2?1:-1)*(1.42-j*.21),y+j*a/levels/10,.82,.42,.081,.54,2)
        }
      }
      if(!glass&&span>6&&a>28){
        // Coursed masonry, recessed bands under cornices and staggered stone piers.
        const profile=style===2||style===5;
        band(0,base+.26,.19,span*2+.42,.51,.32,profile?4:1);
        band(0,h-1.69,.245,span*2+.44,.32,.36,2);
        for(let n of [-1,1]){
          band(n*(span-.51),base+a*.5-.085,.225,.47,a-.17,.35,profile?1:2);
          if(profile)band(n*(span-.51),h-3,.314,.52,5.52,.37,4)
        }
      }
      if(glass&&h>88){
        band(0,h-.82,.302,span*2+.32,.091,.22,6);
        if(style===0)band(0,h-3.79,.224,span*2+.29,.26,.18,3)
      }
      if(roof)band(0,h+.24,-.11,span*2+(axis?-.53:.09),.58,.31,3);
    }
  }
  /* mechanical.js */

 }
 // Story and challenge courses reuse the central avenue every 1440 metres.
 const avenue=new Set(blocks.map(b=>b.x+'|'+b.z));
 for(const b of plots){
   repeatable=avenue.has(b.x+'|'+b.z);
   if(!b.h||b.w<2||b.d<2)continue;
   const base=Math.min(5.45,b.h*.26);
   if(b.step){
     structure(b.x,b.z-b.d+10,b.w,10,b.h*.63+.25,base);
     structure(b.x,b.z+10,b.w,b.d-10,b.h+.25,base)
   }else structure(b.x,b.z,b.w,b.d,b.h+(b.tag?0:.35),base)
 }
 repeatable=true;
 for(const b of terraces)structure(b.x,b.z,b.w,b.d,b.h,b.base);
 repeatable=false;
 for(const part of sectors)for(const cell of part.cells)if(cell.tier){const b=cell.tier;structure(b.x,b.z,b.w,b.d,b.h,b.base)}
 const map=new T.DataTexture(height,2048,2048,T.RedFormat);
 map.needsUpdate=true;uniforms.blocksMap.value=map;
 function batch(list){
  if(!list.length)return;
  const geo=prototype.clone(),mesh=new T.InstancedMesh(geo,shader,list.length),props=new Float32Array(list.length*4),m=new T.Matrix4();
  list.forEach(([x,y,z,w,h,d,k,r,s,f],i)=>{m.makeScale(w,h,d);m.setPosition(x,y,z);mesh.setMatrixAt(i,m);props.set([k,r,s,f],i*4)});
  geo.setAttribute('desc',new T.InstancedBufferAttribute(props,4));mesh.frustumCulled=false;scene.add(mesh);return mesh
 }
 for(const group of groups.values()){group.main=batch(group.body);group.body=null}
 return a=>{
   const sx=Math.sin(a.yaw),sz=Math.cos(a.yaw);
   uniforms.eye.value.set(a.x,a.y,a.z);uniforms.ang.value.set(sx,sz);uniforms.lens.value.set(w/h,a.f,a.pitch,a.roll);
   uniforms.clockSeconds.value=prefs.reducedFX?0:time;uniforms.mode.value=isSunset()?2:theme===2?1:0;uniforms.quality.value=tier;
   const course=!route&&state!=='ready';
   uniforms.repeatZone.value=course?period:0;
   for(const group of groups.values()){
     const offset=course?period*Math.round((a.z-group.z)/period):0;
     group.main.position.z=offset;
     repeatable=group.repeatable;
     let dx=group.x-a.x,dz=group.z+offset-a.z,dist=Math.hypot(dx,dz);
     const visible=(!course||group.repeatable)&&dist<[475,660,810][tier]&&(a.pitch>.55||dx*sx+dz*sz> -143);
     group.main.visible=visible;
     if(visible&&dist<[142,218,262][tier]){
       if(!group.relief){
        group.trim=[];for(const dimensions of group.spec)structure(...dimensions,true);
        group.relief=batch(group.trim);group.trim=null
       }
       if(group.relief){group.relief.visible=true;group.relief.position.z=offset}
     }else if(group.relief){group.relief.visible=false;
       if(dist>485){scene.remove(group.relief);group.relief.geometry.dispose();group.relief.dispose();group.relief=null}
     }
   }
   renderer.resetState();
   target.width=canvas.width;target.height=canvas.height;target.viewport.set(0,0,canvas.width,canvas.height);target.scissor.copy(target.viewport);
   renderer.setRenderTargetFramebuffer(target,frame);renderer.setRenderTarget(target);
   renderer.render(scene,camera);
   meter.calls+=renderer.info.render.calls;meter.tri+=renderer.info.render.triangles;
   renderer.resetState();gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(0,0,canvas.width,canvas.height);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0)
 }
}
