else if(kind<5.5){
      vec3 roofing=mix(vec3(.215,.237,.289),vec3(.47,.49,.518),fract(seed*7.13));
      vec2 form=L.xz/vec2(2.4,3.8);
      float seams=rect(fract(form),vec2(.491),min(vec2(.4),fwidth(form)*.63));
      vec2 edge=min(L.xz,S.xz-L.xz);
      float occlusion=smoothstep(.04,1.47,min(edge.x,edge.y));
      float grit=hash(floor(form*vec2(37.,55.)));
      c=roofing*irradiance*(.76+.208*seams+.066*hash(floor(form))+.092*(grit-.5)*(1.-smoothstep(20.,87.,ds)))*(.53+.47*occlusion);
      float sheen=pow(1.-max(0.,dot(V,N)),4.);
      if(gold)c+=vec3(.036,.001,.072)+vec3(.54,.134,.063)*sheen;
    }else if(kind<6.5)c=night||gold?vec3(1.46,.77,.31):vec3(.79,.68,.53)*irradiance;
    else if(kind<7.5){
      vec2 face=(L.xz-S.xz*.5);
      face.x=abs(face.x)-.914;
      float radius=length(face);
      float rot=atan(face.y,face.x)+clockSeconds*4.+seed*8.;
      float vane=smoothstep(-.15,.07,sin(rot*8.+radius*4.));
      float rings=smoothstep(.66,.87,cos(radius*67.));
      float mech=mix(.095+.23*vane,.49,rings);
      mech=mix(mech,.43,1.-smoothstep(.135,.159,radius));
      c=vec3(.82,.89,.99)*irradiance*mix(mech,.535,smoothstep(.728,.79,radius));
    }else if(kind<8.5){
      float louvre=step(.4,fract(L.y*7.1));
      c=vec3(.32,.36,.415)*irradiance*(.73+.5*louvre);
    }else if(kind<9.5){
      vec2 uv=L.xz/S.xz;
      float line=rect(fract(uv*vec2(12.,6.)),vec2(.464),vec2(.041));
      c=mix(vec3(.53,.62,.71)*irradiance,vec3(.055,.12,.23)+sky*.24,line);
      if(gold)c+=vec3(.32,.049,.124);
    }else if(kind<10.5){
      float radial=length(L.xz-S.xz*.5);
      float border=1.-smoothstep(.072,.128,abs(radial-S.x*.434));
      vec2 v=abs((L.xz/S.xz)-.5);
      float hmark=step(v.x,.158)*step(v.y,.207)*max(step(.098,v.x),step(v.y,.032));
      if(radial>S.x*.486)discard;
      c=mix(vec3(.135,.216,.21),vec3(1.,.87,.5),max(hmark,border))*irradiance;
    }else if(kind<11.5){
      float fin=step(.65,fract(x*1.32));
      c=mix(vec3(.235,.178,.116)*irradiance,(night||gold)?vec3(1.32,.74,.32):vec3(.94,.8,.56)*irradiance,fin);
    }else{
      vec2 uv=L.xz/S.xz;
      float ramp=rect(uv,vec2(.39),vec2(.105));
      c=vec3(.09,.093,.149)*irradiance;
      if(ramp<.02)discard;
      c+=vec3(.11,.112,.16)*(1.-ramp);
    }
    c*=.81+.19*max(0.,N.y);
