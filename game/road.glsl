if(k==99.){
 float tile=floor(col.x+.5);
 if(tile==4.||tile==5.){
   bool cross=mod(clock+1.5,20.)<9.;
   bool walk=tile==4.?cross:!cross;
   c=streetInk(walk?4.:5.,q)*(walk?1.36:1.7);
 }else{
   c=streetInk(tile,q);
   if(col.y<.5)c*=night?vec3(.64,.70,.85):dusk?vec3(.94,.72,.89):vec3(.71+.33*sun);
   else c*=night?1.24:1.03;
 }
}
if(k==10.&&city&&wp.y<.012&&d<322.){
 float ax=abs(wp.x),az=abs(mod(wp.z+36.,72.)-36.);
 float dx=ax<38.?ax:abs(mod(ax+26.,68.)-34.);
 float aa=clamp(.0011*d,.014,.35);
 float noise=fract(52.982*fract(dot(floor(wp.xz*32.),vec2(.06711056,.00583715))));
 float mid=mod(wp.z,72.)-36.;
 bool avenue=ax<12.61;
 float px=avenue?ax:min(dx,az);
 float along=avenue||dx<az?az:ax<38.?dx-7.5:dx;
 float broad=avenue?12.54:5.07;
 if(px<broad+.05){
   float side=sign(wp.x),u=mid*side;
   float turn=step(10.,along);
   float cross=mark(along-7.32,1.34,aa);
   float bars=mark(fract((px+.56)/1.12)-.5,.245,aa*.75);
   float whiteLine=cross*bars;
   float yellow=turn*mark(px-.141,.063,aa*.47);
   float curb=turn*mark(px-broad+.24,.068,aa);
   float approach=avenue?u:(dx<az?mid*side:-sign(mod(wp.z+36.,72.)-36.)*sign(wp.x)*(ax<38.?ax-38.:mod(ax-8.,68.)-34.));
   whiteLine=max(whiteLine,mark(along-9.64,.22,aa)*step(.0,approach));
   float bike=0.,red=0.;
   float grit=texture2D(pigment,wp.xz*vec2(.097,.071)).r;
   if(avenue){
     float dash=mark(fract((wp.z+.3)/6.)-.5,.251,aa*.24);
     whiteLine=max(whiteLine,turn*dash*mark(px-4.2,.077,aa));
     red=turn*mark(px-10.27,1.97,aa);
     whiteLine=max(whiteLine,turn*mark(px-8.25,.094,aa)*mix(1.,dash,step(14.,u)));
     if(px>8.4&&abs(u+4.)<5.){
       vec2 uv=vec2((px-8.42)/3.74,.5-(u+4.)*.1);
       whiteLine=max(whiteLine,streetInk(0.,uv).r);
     }
     if(px<8.2&&abs(u-12.)<3.36){
       vec2 uv=vec2(fract(px/4.14),.5-(u-12.)/6.72);
       whiteLine=max(whiteLine,streetInk(px<4.14?2.:1.,uv).r);
     }
   }else if(dx<az&&mod(floor((ax+26.)/68.),3.)==1.){
     bike=turn*mark(px-4.414,.603,aa);
     whiteLine=max(whiteLine,turn*mark(px-3.81,.069,aa));
     if(abs(u)<1.82&&bike>.5){
       whiteLine=max(whiteLine,streetInk(3.,vec2((px-3.82)/1.2,.5-u/3.64)).r);
     }
   }
   // Repaired asphalt, weathering in the tire paths and cast-iron covers.
   float tire=abs(fract((px+.11)/(avenue?4.12:4.85))-.5);
   float ruts=mark(tire-.212,.063,.068)*smoothstep(5.,19.,along);
   vec2 patch=fract((wp.xz+vec2(3.,13.))*vec2(.12,.058)+.008*grit);
   float edge=min(min(patch.x,1.-patch.x),min(patch.y,1.-patch.y));
   c*=.975+.085*grit-.11*ruts-.083*mark(edge,.006,.006)-.11*step(.86,patch.y);
   vec3 paintLight=night?vec3(.535,.58,.71)+lamps*vec3(.287,.164,.063):
     dusk?vec3(.91,.604,.69):mix(vec3(.73,.805,.92),vec3(1.,.96,.872),sun);
   vec3 lane=red*vec3(.736,.195,.154)+bike*vec3(.081,.49,.374);
   vec3 layer=mix(c,lane*paintLight,(.73+.16*grit-.13*ruts+.055*noise)*max(red,bike));
   float worn=.71+.16*noise+.13*grit-.09*ruts;
   layer=mix(layer,vec3(1.,.686,.143)*paintLight,yellow*worn);
   layer=mix(layer,paintLight*vec3(.997,.986,.93),max(curb,whiteLine)*worn);
   if(d<82.&&detail>.5){
     vec2 cap=vec2(px-(avenue?3.36:1.07),along-17.6);
     float radius=length(cap);
     if(radius<.52){
       float rings=mark(radius-.364,.012,.006)+mark(radius-.22,.015,.008);
       float mesh=step(.43,sin(cap.x*89.)*sin(cap.y*89.));
       layer=mix(layer,paintLight*(.16+.21*rings+.085*mesh+.04*noise),mark(radius,.416,aa*.45));
     }
   }
   c=mix(c,layer,1.-smoothstep(218.,322.,d));
 }
}
if(k==11.&&city&&wp.y>.06&&wp.y<.22&&d<84.){
 vec2 tile=wp.xz/vec2(1.59,1.88);
 float tint=fract(dot(floor(tile),vec2(.75487,.5698)));
 vec2 seam=abs(fract(tile)-.5);
 c*=.95+.12*tint-.28*smoothstep(.48,.5,max(seam.x,seam.y))*(1.-smoothstep(28.,74.,d));
}
