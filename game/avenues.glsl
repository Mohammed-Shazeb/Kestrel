// 73–88 LED panels. A moving wipe changes campaigns. Screen-space
// sampling is avoided, so the content stays attached on curved corners.
if(k>=73.&&k<=88.){
 float id=k-73.;
 vec2 uv=clamp(st.xy,.0,1.);
 if(id<9.){
   float turn=marqueeTime*.071+id*.078;
   float wipe=smoothstep(.86,1.,fract(turn));
   id=mod(id+floor(turn)*4.+(uv.x+.025*uv.y<1.026*wipe?4.:0.),9.);
   uv=(uv-.5)*(.969+.026*cos(marqueeTime*.47+id))+.5;
 }else if(id==10.)uv.x=fract(st.x+marqueeTime*.078);
 vec2 patch=vec2(mod(id,4.),floor(id/4.));
 c=texture2D(showAtlas,(patch+.008+.984*uv)*.25,id>=9.?-3.2:-.38).rgb;
 float dots=sin(uv.x*1314.)*sin(uv.y*1314.);
 c*=1.035+(night?.043:.01)+(1.-smoothstep(4.,19.,d))*.076*dots;
 if(id==15.)c+=vec3(1.,.61,.15)*step(.968,abs(q.y*2.-1.))*smoothstep(.36,.85,sin(st.x*160.+marqueeTime*2.));
}
if(k>=89.&&k<=92.){
 float t=k-89.;
 vec2 patch=vec2(mod(t,2.),floor(t*.5));
 vec3 wallTex=texture2D(wallAtlas,(patch+.003+.994*q)*.5).rgb;
 float zone=fract(sin(dot(floor(st.xy),vec2(7.4,13.7)))*1721.23);
 c=wallTex*col*(.95+.11*zone);
 c*=night?vec3(.34,.4,.57):dusk?mix(vec3(.67,.56,.72),vec3(1.33,.87,.64),sun):vec3(.69,.76,.86)+vec3(.49,.43,.34)*sun;
 if(night||dusk){
   vec2 pane=q*vec2(t==2.?3.:t==1.?5.:6.,4.);
   vec2 little=abs(fract(pane)-.5);
   float light=fract(sin(dot(floor(pane)+floor(st.xy)*6.,vec2(7.123,11.47)))*146.19);
   float opening=(1.-smoothstep(.29,.34,little.x))*(1.-smoothstep(.26,.32,little.y));
   c+=vec3(.98,.66,.33)*step(.69,light)*opening*(dusk?.32:.82)*smoothstep(.007,.26,wallTex.b);
 }
}
if(k==93.){
 vec2 stone=wp.xz;
 stone.x+=mod(floor(stone.y/.74),2.)*.81;
 vec2 tile=stone/vec2(1.62,.74);
 float noise=fract(52.982*fract(dot(floor(tile),vec2(.06711,.00583))));
 float joint=smoothstep(.0,.025,min(fract(tile.x),fract(tile.y)));
 vec2 streetLight=wp.xz-vec2(38.,122.);
 float glow=1.-smoothstep(5.,42.,length(streetLight));
 c=col*(.91+.142*noise)*(.8+.2*joint)*(night?.32:.78+sun*.29);
 c+=vec3(.18,.055,.035)*glow*(night?1.:.38);
}
if(k==94.)c=col*(1.03+.15*cos(wp.y*17.));
if(k==98.){
 vec2 p=q-.5;
 if(length(p)>.49)discard;
 float line=max(abs(p.x+p.y*.43-.042)-.059,abs(p.y-.053)-.245);
 float cap=max(abs(p.x)-.2,abs(p.y+.22)-.057);
 c=min(line,cap)<.0?vec3(1.):vec3(.642,.14,.79);
}
if(k==95.)c=col*(.81+.28*sin(marqueeTime*2.+wp.y*2.5+wp.x*3.2));
if(night&&k<4.&&abs(wp.x-32.)<70.&&wp.z>20.&&wp.z<265.){
 float shine=1.-smoothstep(20.,95.,wp.y);
 c+=shine*mix(vec3(.043,.119,.234),vec3(.223,.04,.082),.5+.5*sin(.094*(wp.x+wp.z)+.6*sin(marqueeTime*.36)));
}
if((k==10.||k==11.||k==16.||k==93.)&&wp.y<9.&&abs(wp.x-16.)<58.&&wp.z>0.&&wp.z<255.){
 float s=sin(wp.z*.17+wp.x*.048);
 float scatter=.49+.35*sin(wp.x*.73+wp.z*.092+sin(wp.z*.76))+.07*sin(wp.z*8.);
 c+=mix(vec3(.047,.19,.32),vec3(.38,.049,.11),.5+.5*s)*scatter*(night?1.:dusk?.61:.16);
}
