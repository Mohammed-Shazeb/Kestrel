// Reflected sky and the silhouettes of neighbouring towers, seen through slightly bowed glass.
    vec3 glassRay=R;
    glassRay.xz+=N.zx*(pane-.51)*.014;
    glassRay.y+=(room-.5)*.012;
    float facing=clamp(dot(glassRay,sun),0.,1.);
    float lowSun=pow(facing,6.);
    vec3 reflection=mix(haze,sky,smoothstep(-.09,.74,glassRay.y));
    if(gold){
      float stripe=sin(glassRay.y*78.+glassRay.z*3.+sin(glassRay.x*9.)*.8);
      reflection=mix(vec3(1.42,.63,.28),vec3(.98,.36,.48),smoothstep(.0,.43,glassRay.y));
      reflection=mix(reflection,vec3(.33,.25,.69),smoothstep(.22,.78,glassRay.y));
      reflection+=vec3(.62,.44,.19)*lowSun+.05*stripe;
    }
    float hit=0.,dist=0.;
    if(ds<460.&&quality>.5){
      for(int i=0;i<8;i++){
        float t=5.+float(i)*9.+float(i*i)*1.48;
        vec2 pos=P.xz+glassRay.xz*t;
        float hi=city(pos);
        if(hi>P.y+glassRay.y*t&&hi>1.){
          hit=hi;dist=t;
          if(ds<155.){
            float lo=max(.1,t-(9.+(2.*float(i)-1.)*1.48));
            for(int k=0;k<3;k++){
              float m=(lo+dist)*.5,ht=city(P.xz+glassRay.xz*m);
              if(ht>P.y+glassRay.y*m&&ht>1.){dist=m;hit=ht;}else lo=m;
            }
          }
          break;
        }
      }
    }
    if(hit>0.){
      vec3 pt=P+glassRay*dist;
      vec2 coord=vec2((pt.x+pt.z)/3.35,pt.y/3.83);
      float win=rect(fract(coord),vec2(.34,.36),aa);
      vec3 other=vec3(.215,.255,.355)+.20*hash(vec2(hit,seed));
      reflection=mix(other,other*.53,win)*irradiance;
      if(night||gold)reflection+=vec3(1.,.63,.28)*win*step(.78,hash(floor(coord)))*.52;
      if(gold)reflection+=vec3(.154,.061,.115)*(.14+.79*air)+vec3(.68,.31,.074)*smoothstep(.81,1.,pt.y/hit);
    }else{
      reflection*=.43+.57*smoothstep(-.19,.045,glassRay.y);
      reflection+=warm*pow(facing,114.)*(night?0.:1.24);
    }
    float fres=pow(max(0.,1.-abs(dot(N,V))),3.);
    vec3 tint=style==3.?vec3(.73,.83,1.):vec3(.61,.9,.98);
    if(gold)tint=mix(tint,vec3(1.,.89,.93),.5);
    vec3 windowColor=mix(vec3(.035,.055,.086),reflection*tint,.52+.26*room+.21*fres);
    vec3 skyLine=mix(vec3(.43,.66,.84),vec3(.88,.91,.97),1.-smoothstep(-.24,.42,R.y));
    if(!night)windowColor+=mix(skyLine,vec3(1.,.58,.34),gold?.88:.03)*(.061+.165*fres)*(.48+.44*row);
    // Recessed rooms. Project through the pane to the first side wall, floor, ceiling or back wall.
    float on=step(night?.585:gold?.664:.895,room*.74+row*.26);
    vec3 lamp=mix(vec3(1.32,.78,.32),vec3(.74,.95,1.14),step(.72,row));
    float office=.71;
    if(ds<230.&&quality>.5){
      vec2 panePos=clamp((uv-.5)/sz,-.999,.999);
      vec2 ray=-vec2(mix(V.x,V.z,side),V.y)/max(.14,abs(dot(N,V)));
      vec2 t=(1.-sign(ray)*panePos)/max(abs(ray),vec2(.001));
      float depth=min(2.3,min(t.x,t.y));
      vec2 local=panePos+ray*depth;
      float ceiling=step(.999,local.y);
      float lightBox=rect(vec2(local.x*.5+.5,fract(depth*.96)),vec2(.29,.088),aa);
      float wallShade=.87-.25*abs(local.x)-.16*depth;
      float shade=step(.51,pane)*step(.39,fract(local.x*3.+depth*.61))*step(local.y,-.27);
      office=wallShade+.15*local.y+ceiling*(.15+.79*lightBox)-.26*shade;
      office=mix(max(.13,office),.63,smoothstep(86.,218.,ds));
      windowColor+=vec3(.11,.14,.19)*office*(night?.15:.66);
    }
    windowColor=mix(windowColor,lamp*office,on*(night?.95:gold?.84:.4)*(1.-.46*fres));
    float blinds=step(.755,pane)*smoothstep(.44,.47,uv.y-pane*.32+.08);
    float slats=.87+.13*cos(uv.y*104.)*(1.-smoothstep(.016,.05,aa.y));
    windowColor=mix(windowColor,vec3(.66,.62,.53)*irradiance*slats+lamp*.29*on,.67*blinds);
    if(gold){
      float band=smoothstep(.22,.88,air)*(.031+.33*lowSun);
      windowColor+=vec3(1.,.42,.076)*(band+.21*lit*light)+vec3(.005,.0,.034);
      windowColor*=mix(vec3(.81,.75,.886),vec3(1.07,.98,.88),light*lit);
    }
