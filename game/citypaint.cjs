// The sunset edition uses the same mesh, façade photographs and height fields
// as daylight. Coordinates here refer to the original, unpatched document.
module.exports=(replace,after,read,at)=>{
 // A small, seamless sheet of pigment. Broad facets, dry bristles and ink
 // hatch occupy separate channels. Hardware mipmaps soften the marks in flight.
 after(757,`
 let cityBrush,goldBlocks,goldDistrict;
 function pigmentSheet(){
   const N=512,rgba=new Uint8Array(N*N*4);
   let state=77837;
   function sample(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
   for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i+=4){
     rgba[i]=128;
     rgba[i+1]=94+sample()*68;
     const a=(x+y+(sample()-.5)*1.6+512)%8,b=(x*2-y+sample()+512)%16;
     rgba[i+2]=(a<1.7?181:0)+(b<2.7?74:0);
     rgba[i+3]=255;
   }
   for(let j=0;j<6700;j++){
     const dry=j>=1700,x=sample()*N,y=sample()*N,span=12+sample()*(dry?50:81);
     const width=1+sample()*(dry?2:17),slope=(dry?-.19:-.34)+sample()*.22;
     const dye=30+sample()*196,lean=sample()*.9;
     for(let u=0;u<span;u++){
       const tip=Math.min(1,(span-u)*.14,.28+u*.084);
       const h=width*tip*(.81+sample()*.21);
       for(let v=0;v<h;v++){
         const X=(x+u+v*lean)&511,Y=(y+slope*u+v)&511;
         const i=((Y*N+X)<<2)+(dry?1:0);
         rgba[i]=rgba[i]*.25+dye*.75;
       }
     }
   }
   const t=tex();
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   for(let axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.REPEAT);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   return t
 }

 // Scan toward the viewer from bearing .36. Commit the previous height
 // before accumulating the current cell, so a roof does not shadow itself.
 function sunsetShadows(field,N,meters){
   const scan=new Float32Array(N*2),fall=.36*meters/N;
   for(let z=N-1;z>=0;z--){
     let u=N-Math.floor(z*.3764);
     for(let p=z*N;p<(z+1)*N;p++,u++){
       const h=scan[u];
       scan[u]=Math.max(field[p],h-fall);
       field[p]=h
     }
   }
   const t=tex();
   gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,N,N,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,field);
   return t
 }`);
 replace(1704,1704,'function districtShadow(sunset=false){');
 after(1713,'if(sunset)return sunsetShadows(field,N,cityBounds.span);');
 replace(2212,2212,`
 const golden=isSunset();
 uf(world,'golden',golden?1:0);
 gl.activeTexture(gl.TEXTURE3);
 uf(world,'openCity',route?1:0);
 const shade=golden?(route?(goldDistrict??=districtShadow(true)):(goldBlocks??=sunsetShadows(dem.slice(),1024,1440))):
                     (route?(fullShadow??=districtShadow()):shadeTex);
 gl.bindTexture(gl.TEXTURE_2D,shade);
 gl.uniform1i(loc(world,'shade'),3);
 gl.activeTexture(gl.TEXTURE5);
 gl.bindTexture(gl.TEXTURE_2D,cityBrush??=pigmentSheet());
 gl.uniform1i(loc(world,'pigment'),5);`);

 // Retain the integral material ID used by all themes. The four exact
 // fractional codes tell the sunset shader which way a façade faces.
 after(839,`
 if(k<4)k+=(b[0]>a[0]?1:b[2]>a[2]?2:b[0]<a[0]?3:4)/16;`);
 after(478,`
 uniform float golden;
 uniform sampler2D pigment;
 const vec2 duskSun=vec2(.352274,.935897);

 float roomSeed(vec2 id){
   vec2 n=fract((id+vec2(12.1,5.7))*vec2(.1371,.1183));
   return fract((n.x+3.)*(n.y+4.)*(n.x+n.y+2.));
 }

 vec3 eveningFacade(float k,vec3 wp,float d,vec3 ray,vec2 normal,float sun,vec3 albedo){
   vec2 surface=vec2(wp.x+wp.z,wp.y);
   float lot=floor(col.b*97.+.17)+k*31.;
   float hue=fract(lot*.618034);
   vec3 stroke=texture2D(pigment,surface/37.+hue).rgb;
   float dab=(stroke.r-.5)*.64+(stroke.g-.5)*.4;
   float high=smoothstep(9.,165.,wp.y+dab*8.);
   float side=dot(normal,duskSun);
   float light=smoothstep(.04,.42,side)*(.22+.78*sun)*(.42+.58*high);
   float sunset=.62+.38*high;
   float tone=dot(albedo,vec3(.29,.52,.19));
   float value=.51*tone+.49*floor(7.*tone+.47+dab)/7.;
   float line=smoothstep(.038,.25,tone);
   vec3 cool=mix(vec3(.26,.17,.36),vec3(.20,.32,.57),hue);
   vec3 hot=mix(vec3(.98,.255,.20),vec3(1.08,.59,.39),hue);
   if(k==1.){
     cool=mix(cool,vec3(.39,.14,.245),.59);
     hot*=vec3(.98,.75,.71);
   }
   vec3 stone=mix(cool,hot,light);
   stone*=.22+value*(k==1.?1.91:1.14)+dab;
   stone+=vec3(.215,.078,.103)*high*(.34+.66*light);
   stone*=1.-stroke.b*(.31-.23*light);
   stone*=mix(.24,1.,line);

   // The four crops have different window spacings and sash widths.
   // Align new lights to the glazing and preserve the atlas's stone lintels.
   vec2 count=k==0.?vec2(9.,7.):k==1.?vec2(6.,5.):k==2.?vec2(14.,7.):vec2(12.,7.);
   vec2 pitch=k==0.?vec2(66.,91.5):k==1.?vec2(104.,126.):k==2.?vec2(44.,89.):vec2(51.5,89.);
   vec2 first=k==0.?vec2(50.,53.):k==1.?vec2(52.,67.):k==2.?vec2(22.,47.):vec2(24.,44.);
   vec2 panel=(5.115+616.77*fract(st.xy)-first)/pitch+.5;
   vec2 cell=fract(panel)-.5;
   vec2 id=floor(panel)+floor(st.xy)*count+vec2(lot,lot*.5);
   vec2 frame=k==0.?vec2(.265,.287):k==1.?vec2(.257,.294):vec2(.455,.431);
   vec2 gap=frame-abs(cell);
   float edge=min(gap.x,gap.y);
   float facing=clamp(abs(dot(ray.xz,normal)),.04,1.);
   float softness=min(.19,.012+d*.00031/facing);
   float pane=smoothstep(-softness,softness,edge);
   float room=roomSeed(id);
   float band=roomSeed(vec2(id.y,lot));
   float farFade=1.-smoothstep(125.,435.,d/(.39+.61*facing));
   float office=step(1.5,k);
   float lit=step(.71+.12*light+.105*office-.18*band,room);
   float warmth=fract(room*17.31+band);
   vec3 bulb=warmth<.143?vec3(.59,.54,.89):mix(vec3(1.14,.49,.19),vec3(1.21,1.01,.65),warmth);
   float glow=(.97-.55*cell.y)*(.59+.53*line)*(.80+.32*band);

   // Warm sky bands travel across the glass as the camera banks.
   vec2 bounce=reflect(ray.xz,normal);
   float sky=smoothstep(.28,.96,dot(bounce,duskSun)+.17*dab);
   float stripe=smoothstep(.47,.83,sin(surface.x*.071+.092*wp.y+dab));
   vec3 reflection=mix(vec3(.125,.18,.37),vec3(.46,.38,.72),hue);
   reflection=mix(reflection,vec3(.98,.395,.356),sky*sunset);
   reflection*=.38+.51*high+.19*stripe+.2*(1.-facing);
   vec3 glass=reflection*(.29+.85*value+.19*office+.47*dab);
   glass+=vec3(.09,.035,.099)*light;
   glass*=.35+.65*line;
   if(k==2.)glass+=vec3(.075,.074,.142)*value;
   if(detail>.5&&d<125.){
     float close=1.-smoothstep(58.,125.,d);
     float sash=max(1.-smoothstep(.008,.026,abs(cell.x)),office*(1.-smoothstep(.007,.021,abs(cell.y-.145))));
     float blind=step(.57,band)*step(cell.y,.18-warmth*.5);
     float slat=step(.45,fract(cell.y*14.));
     float occlusion=(1.-smoothstep(.0,.06,edge))*.38;
     glow*=1.-close*min(.79,.54*sash+blind*(.24+.18*slat)+occlusion);
     glass*=1.-close*(occlusion+.28*sash);
     stone+=vec3(.29,.136,.081)*close*(1.-smoothstep(.008,.04,abs(cell.y-frame.y)))*step(0.,gap.x);
   }
   glass=mix(glass,bulb*glow,lit*farFade*.92);
   vec3 color=mix(stone,glass,pane);
   color+=bulb*lit*farFade*.13*smoothstep(-.11,.05,edge);
   color+=vec3(.17,.069,.095)*stripe*high*light;
   return color*(.79+.21*smoothstep(1.,25.,wp.y));
 }`);
 after(484,`
 bool dusk=golden>.5;
 vec3 view=pos/max(d,.001);
 float wall=floor(fract(st.z)*16.+.5);
 vec2 outward=wall==1.?vec2(0.,-1.):wall==2.?vec2(1.,0.):wall==3.?vec2(0.,1.):vec2(-1.,0.);`);
 after(487,`
 if(dusk&&k<4.)map+=outward*(openCity>.5?3.25/5616.:2.85/1440.);`);
 after(520,`
 if(dusk)c=eveningFacade(k,wp,d,view,outward,sun,c);
 else{`);
 after(556,'}');

 // Street paint reflects the sky in long, interrupted streaks. Keep the
 // original wet asphalt and manhole treatment for the other environments.
 after(569,`
 if(dusk){
   vec3 fleck=texture2D(pigment,road*vec2(.079,.027)).rgb;
   float grazing=1.-abs(view.y);
   float wash=wet*.36+fleck.r*.68;
   c=mix(vec3(.079,.068,.17),vec3(.245,.215,.42),.55*wash+.43*sun);
   c+=vec3(.24,.121,.19)*sun*wet*wash;
   c+=vec3(.12,.18,.33)*grazing*grazing*wash;
   c+=vec3(.57,.265,.116)*lamps*(.12+.73*smoothstep(.55,.84,wash));
   c+=vec3(.067,.053,.074)*(grit+fleck.g-.52);
   c=mix(c,vec3(.97,.648,.322),paint*(.64+.27*wash));
 }else{`);
 after(583,'}');
 after(600,`
 if(dusk){
   vec3 scuff=texture2D(pigment,wp.xz/21.).rgb;
   float grain=(scuff.r-.5)*.38+(scuff.g-.5)*.26-scuff.b*.22;
   float roof=smoothstep(5.,22.,wp.y);
   vec2 border=min(q,1.-q);
   float lip=1.-smoothstep(.002,.029,min(border.x,border.y));
   vec3 blue=mix(vec3(.14,.123,.27),vec3(.26,.27,.502),roof);
   c=(blue+vec3(.171,.084,.064)*sun)*(.54+gray*1.81+grain);
   vec2 grid=abs(fract(wp.xz*vec2(.54,.36)+scuff.g*.013)-.5);
   float joint=smoothstep(.481,.497,max(grid.x,grid.y));
   c*=1.-.22*joint*roof*(1.-smoothstep(5.,31.,d));
   c+=vec3(.57,.206,.109)*lip*roof*(.43+.57*sun);
   c+=vec3(.35,.138,.049)*lamps*(1.-roof)*(.31+scuff.r);
 }`);

 // A broken path of sunlight follows the horizontal reflection direction.
 // The two scales of horizontal marks drift independently of the camera.
 after(602,`
 if(dusk){
   vec2 bearing=view.xz/max(.001,length(view.xz));
   float along=dot(bearing,duskSun);
   float across=abs(dot(bearing,vec2(duskSun.y,-duskSun.x)));
   vec2 river=vec2(dot(wp.xz,vec2(duskSun.y,-duskSun.x)),dot(wp.xz,duskSun));
   vec3 swell=texture2D(pigment,river*vec2(.006,.031)+clock*vec2(.0083,-.011)).rgb;
   vec3 ripple=texture2D(pigment,river*vec2(.014,.108)+clock*vec2(-.014,.028)).rgb;
   float wave=swell.r*.49+ripple.r*.35+ripple.g*.16;
   float low=1.-smoothstep(.08,.81,abs(view.y));
   float path=step(0.,along)*(1.-smoothstep(.01,.175,across+(.5-wave)*.22));
   float glint=smoothstep(.515,.675,wave+.045*path);
   c=mix(vec3(.178,.174,.369),vec3(.593,.49,.784),.57*low+.33*wave);
   c=mix(c,vec3(1.,.405,.484),smoothstep(.58,1.,along)*(.16+.6*low));
   c+=vec3(.38,.34,.48)*(wave-.46);
   c+=vec3(.529,.293,.241)*glint*(.28+.63*low);
   c=mix(c,vec3(1.33,1.04,.53),path*(.16+.82*glint)*(.57+.43*low));
 }else{`);
 // Sample continuous world coordinates rather than repeating highlights
 // at the edge of every water tile.
 replace(603,606,`
   vec2 p=wp.xz;
   vec2 a=texture2D(pigment,p*vec2(.004,.024)+clock*vec2(.003,-.007)).rg;
   vec2 b=texture2D(pigment,p.yx*vec2(.036,.008)+clock*vec2(.011,.006)).rg;
   float swell=dot(a+b-1.,vec2(.59,.41));
   float chop=sin(.29*p.x+sin(.48*p.y+clock)+swell*6.+clock*1.3);
   float shore=1.-smoothstep(.12,.83,abs(view.y));
   float bearing=atan(view.x,view.z+.00001);
   vec2 reflection=vec2(.49+.37*asin(sin(bearing)),.69+.41*view.y);
   reflection+=vec2(.017*swell,.098*swell+.014*chop);
   vec3 reflected=texture2D(viewSky,clamp(reflection,.004,.996)).rgb;
   float glitter=smoothstep(.2,.46,swell*1.22+.095*chop);
   float gold=pow(max(0.,cos(bearing-.54+.27*swell)),32.);
   vec3 deep=day?vec3(.068,.214,.257):vec3(.014,.041,.077);
   c=mix(deep,reflected,.12+shore*.57)+swell*(day?.148:.07);
   c+=vec3(1.,.86,.65)*glitter*(.053+.48*gold)*(.48+.52*shore);
   if(night)c+=vec3(.91,.49,.23)*glitter*shore*.32;
 }`);
 after(623,`
 if(dusk){
   if(col.g>1.1||col.r>1.32)c=col*vec3(1.17,1.04,.91);
   else{
     float warm=smoothstep(.075,.3,col.r-col.b);
     c=col*mix(vec3(.46,.43,.82),vec3(1.27,.71,.73),sun);
     c+=vec3(.044,.035,.101)*smoothstep(.03,.39,gray);
     c+=vec3(.28,.111,.038)*warm;
   }
 }`);
 after(635,`
 if(dusk){
   vec3 glass=mix(vec3(.12,.088,.24),vec3(.92,.404,.288),smoothstep(.1,.94,st.y));
   c=k==25.?col*.73+glass*.26:glass*.54+windows*.27;
 }`);
 after(649,`
 if(dusk){
   float shopLight=smoothstep(.37,.82,c.r);
   c*=mix(vec3(.61,.52,.87),vec3(1.4,.995,.721),shopLight);
   c+=vec3(.125,.053,.092)*lamps;
 }`);
 after(669,`
 if(dusk)c=c*vec3(1.02,.812,.93)+vec3(.063,.024,.066)*sun;`);
 replace(638,638,'if(day&&!dusk)discard;');
 after(642,`
 if(dusk){
   alpha*=.61;
   c=k==28.?vec3(1.,.781,.521):vec3(.956,.12,.089);
 }`);
 replace(671,671,'if(k==41.){if(day&&!dusk)discard;c*=1.92;}');
 after(515,`
 if(dusk){
   alpha*=8.;
   if(col.b>col.r)c=vec3(1.22,.89,.57);
 }`);
 after(509,`
 if(dusk)c=mix(c*vec3(.49,.623,.963),vec3(.884,.335,.121)*(.63+leaf*.38),sun*leaf);`);

 // Layer the silhouettes through cooler air below the skyline and a warm
 // veil looking into the disk. Water carries its own reflective haze.
 replace(683,683,`
 if(dusk){
   float disk=max(0.,dot(view,vec3(duskSun.x*.9902,.13954,duskSun.y*.9902)));
   float warmth=smoothstep(.57,.998,disk);
   float farSky=smoothstep(-.38,.18,view.y);
   fog=mix(vec3(.326,.252,.581),vec3(.798,.492,.694),farSky);
   fog+=vec3(.296,.133,-.065)*warmth;
   haze=1.-exp(-max(0.,d-13.)*(.00164+.00065*warmth));
   if(detail<.5)haze+=.12*smoothstep(198.,397.,d);
   if(k==12.)haze*=.32;
   c+=vec3(.238,.114,.039)*pow(disk,39.)*(.26+.74*haze);
 }else `+at(683).trim());
};
