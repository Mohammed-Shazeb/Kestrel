// Source patches against Open Skies. Coordinates and scales are in meters.
module.exports = (replace,after,at,read) => {
 require('./streets.cjs')(replace,after,read);
 // The pedestrian meshes encode a signed joint index and stature in the
 // per-vertex data. Parent rotations keep the elbows and knees connected.
 replace(443,447,`
 if (data.z==43.) {
   float phase=rotation;
   float side=sign(data.x),bone=abs(data.x);
   float swing=side*sin(phase),lift=phase<0.?0.:max(0.,side*cos(phase));
   float bend=.49*lift*lift;
   float a=.354*swing+.47*bend;
   if(bone==2.){
     m.yz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*(m.yz-vec2(.475,0.))+vec2(.475,0.);
   }
   if(bone==1.||bone==2.){
     m.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*(m.yz-vec2(.936,0.))+vec2(.936,0.);
     m.y-=.052*swing*swing;
     m.y+=.076*lift;
   }else{
     if(bone==3.||bone==4.){
       float e=.25-.093*swing;
       if(bone==4.)m.yz=mat2(cos(e),-sin(e),sin(e),cos(e))*(m.yz-vec2(1.094,-.026))+vec2(1.094,-.026);
       float b=-.34*swing;
       m.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*(m.yz-vec2(1.406,0.))+vec2(1.406,0.);
     }
     m.z+=m.x*.18*sin(phase)*smoothstep(.96,1.42,m.y);
     m.y+=.021*cos(phase*2.)*smoothstep(.9,1.31,m.y);
     m.x+=.013*cos(phase)*smoothstep(.85,1.36,m.y);
   }
   m*=data.y;
 }
 if (data.z==49. || data.z==50.){
   float phase=mod(clock+1.5,20.);
   bool go=data.z==49. ? phase<9. : phase>=10.&&phase<19.;
   float light=go?0.:1.;
   m.y+=light*.77;
 }
 `);
 replace(511,511,`
 if(k==43.){
    c*=day?mix(vec3(.76,.83,.99),vec3(1.11,1.04,.96),sun):vec3(.61,.66,.83)+lamps*vec3(.24,.14,.08);
    if(dusk)c*=mix(vec3(.89,.76,1.02),vec3(1.18,.89,.79),sun);
 }`);
 // Additional façade depth. Window parallax, mullions and lintels anchored to the atlas.
 after(554,`
 if(detail>.5 && d<165. && wp.y>5.6){
   vec2 count=k==0.?vec2(6.,7.):k==1.?vec2(7.,6.):k==2.?vec2(10.,10.):vec2(12.,9.);
   vec2 panelUV=st.xy*count;
   vec2 cell=fract(panelUV);
   vec2 margin=min(cell,1.-cell);
   vec2 frame=k<2.?vec2(.19,.13):vec2(.052,.063);
   vec2 inset=margin-frame;
   float pane=smoothstep(-.014,.02,min(inset.x,inset.y));
   float nearDetail=1.-smoothstep(58.,165.,d);
   float recess=1.-smoothstep(0.,.108,min(cell.x-frame.x,cell.y-frame.y));
   float sill=1.-smoothstep(.006,.037,abs(1.-cell.y-frame.y));
   float room=fract(dot(floor(panelUV),vec2(.618,.314))+.57);
   float blinds=1.-smoothstep(.02,.08,abs(fract(cell.y*8.)-.27));
   c*=1.-nearDetail*pane*(recess*.355+.13*blinds*step(.68,room));
   c+=vec3(.11,.105,.09)*sill*nearDetail*step(-.017,inset.x)*(day?.55+.45*sun:.45);
   if(k<2. && d<46.) {
      float brickY=wp.y*5.8;
      float joint=step(.94,fract(brickY))+step(.958,fract((wp.x+wp.z)*2.95+floor(brickY)*.5));
      c*=1.-.082*min(1.,joint)*(1.-pane)*(1.-smoothstep(23.,46.,d));
   }
   if(night && room>.80) c+=vec3(.119,.069,.029)*pane*nearDetail*(.25+.75*cell.y);
 }
 `);
 // World shader signal indicators only, rendered opaque and legible at night.
 after(672,`
 if(k==49. || k==50.) {
    float phase=mod(clock+1.5,20.);
    bool go=k==49.?phase<9.:phase>=10.&&phase<19.;
    c=go?vec3(.12,1.29,.71):vec3(1.5,.128,.052);
 }
 `);
 replace(1051,1057,`
 let areaQuery=0;
 function nearby(x,z,r=0){
  let out=[],query=++areaQuery;
  for(let i=floor((x-r)/72);i<=floor((x+r)/72);i++)for(let j=floor((z-r)/72);j<=floor((z+r)/72);j++){
   let cell=spatial.get(cellId(i,j));if(!cell)continue;
   for(let k=0;k<cell.length;k++){
    let b=cell[k];if(b.query===query)continue;b.query=query;
    if(abs(x-b.x)<=b.w+r && abs(z-b.z)<=b.d+r)out.push(b)
   }
  }
  return out
 }
 function streetProp(x,z,w,d,h,base=0){registerVolume(x,z,w,d,h,base,'prop')}
 function rooftop(x,z,w,d,h,base){registerVolume(x,z,w,d,h,base,'roof')}
 `);
 // Keep the access streets wide enough for side ramps and crossing vehicles.
 after(1058,'const pavements=new Map();');
 after(1080,`if(type!=='water')pavements.set(cellId(i,j),{x,z,park:type==='park'});`);
 after(1058,`
 function pavementAt(x,z){
   if(x>=12.65&&x<=65&&z>=81&&z<=135)return .16;
   if(abs(x)>1000&&crossLink(x,z))return .11;
   // Match the water-skimming surface used by the existing controller.
   if(onLiberty(x,z))return .62;
   if(abs(x-avenueSpine(z))<12)return .108;
   if(gardenCell(x,z))return .035;
   if(waterAt(x,z))return .02;
   if(z>0&&z<1440&&abs(x)<552){
     const t=z%72;
     if((z<648||z>1080)&&abs(x)>=12.65&&abs(x)<18&&t>5&&t<67)return .16;
     if(abs(x)>=18&&abs((abs(x)+26)%68-34)>5.15&&t>5.15&&t<66.85)return .128;
     return 0
   }
   const lot=pavements.get(cellId(floor((x-Math.sign(x)*8)/68),floor(z/72)));
   if(!lot)return 0;
   const a=abs(lot.x-x),b=abs(lot.z-z);
   return lot.park?(a<30&&b<31?.09:0):(a<27&&b<29?.14:0)
 }
 `);

 replace(1648,1649,`
 for(let dx of [-212,212]){
   face([dx-8,11,z],[dx+8,11,z],[dx+8,11,Z],[dx-8,11,Z],10,[.182,.184,.211],1,2);
   for(let k=0;k<9;k++)face([dx-.07,11.02,z+k*8],[dx+.07,11.02,z+k*8],[dx+.07,11.02,z+k*8+4],[dx-.07,11.02,z+k*8+4],16,amber);
 `);
 replace(1651,1651,`let x=dx+v*8;`);
 replace(1655,1655,`for(let j of [52,58,68])box(dx-8,j,z-2,dx+8,j+2,z+2,16,steel,16,amber)`);
 after(1548,`
 if(h0+h1>0)for(let s of [-1,1]){
   let x=12.65*s;
   face([x,0,z],[x,0,Z],[x,h1,Z],[x,h0,z],11,steel,5,1);
 }
 if(h0+h1>0)for(let x of [-212,212]){
    let a=h0?11:0,b=h1?11:0;
    face([x-8,a,z],[x+8,a,z],[x+8,b,Z],[x-8,b,Z],10,[.183,.193,.211],1,2);
    for(let s of [-1,1]){
      let side=x+s*8;
      face([side,0,z],[side,0,Z],[side,b,Z],[side,a,z],11,steel,5,1);
      beam([side,a+.12,z],[side,b+.12,Z],.12,steel);
    }
 }
 `);
 replace(1555,1557,`
 if(i===1&&s>0){
   for(let t of [77,135])face([X,.16,t],[U,.16,t],[U,.16,t+4],[X,.16,t+4],11,[1.05,.86,1.12]);
 }else face([X,.16,z+5],[U,.16,z+5],[U,.16,Z-5],[X,.16,Z-5],11,[1.05,.86,1.12],1,6);
 beam([X,.18,z+5],[X,.18,Z-5],.084,[.64,.54,.56]);
 if(h0+h1>0)beam([X,h0+.087,z],[X,h1+.087,Z],.089,brass);
 `);
 // The observation platform remains part of the city after launch. Carry it
 // off a setback roof so its support does not block traffic below.
 replace(1726,1726,`
 function stationPart(x,z,w,d,b,y,mat,color){
   box(x-w,b,z-d,x+w,y,z+d,mat,color,16,steel);
   registerVolume(x,z,w,d,y,b,b>190?'roof':'building')
 }
 stationPart(-36,-34,12.2,15,0,184,3,[.86,.92,1]);
 stationPart(-36,-34,9,12,184,204,2,[.86,.92,1]);
 stationPart(-36,-34,6,9,204,216,3,[.76,.83,.9]);
 stationPart(-18,-30,19,1.1,212,215,16,steel);
 stationPart(0,-15,1.1,15.8,212,215,16,steel);
 stationPart(0,0,.61,.61,215,217.75,16,steel);
 registerVolume(0,0,1.61,1.61,218,217.72,'roof');
 for(let x=-33;x<1;x+=4)box(x,214.5,-28.88,x+.45,214.82,-28.82,16,amber);
 for(let z=-29;z<1;z+=4)box(1.09,214.5,z,1.15,214.82,z+.45,16,amber);
 `);
 replace(2222,2222,`if(!arc&&(route?abs(route.x)<485&&abs(route.z)<485:p.z<3||p.y>180&&p.z<34))draw(tower.b,tower.n,0);`);
 replace(1559,1559,`
 let width=34+rnd()*10,dist=17+l*68+rnd()*4;
 if(l>0&&l<7){dist=streetX(l)+10+rnd()*1.4;width=Math.min(width,streetX(l+1)-dist-10.1)}
 let x=s>0?dist:-dist-width,X=x+width,a=z+8+rnd()*3,b=Z-8-rnd()*3,n=(a+b)/2,m=(x+X)/2;
 `.replace('10+rnd()*1.4','10+hashCity(i,l,11)*1.4'));
 replace(1576,1576,`box(x,0,a,X,H*.63+.25,cut,1,c,11,white);box(x,0,cut,X,H+.25,b,1,c,11,white);`);
 after(1602,`
 rooftop(m,n,width/2-u+.09,(b-a)/2-u+.09,H+.25,H-h);
 `);
 after(1607,`rooftop(m-.5,n,4.5,4,H+3,H);`);
 replace(1609,1609,`
 if(rnd()<.47){cylinder(m,H+3,n,.25,13,trim,6,.1);cylinder(m,H+16,n,.36,.72,rose,6);streetProp(m,n,.28,.28,H+16.72,H+3)}
 `);
 replace(1610,1610,`
 // Cooling banks share one layout with their collision surfaces. Keep the
 // city's seeded random stream independent of this decorative variation.
 const bank=(i+3*l+(s<0?3:0)+kind)%5;
 for(let r=0;r<(bank===2?1:bank%2?2:3);r++){
   let xx=m-6+5*r,zz=n-10;
   if(bank===1){xx=m-8;zz=n-5+6*r}
   if(bank===2){xx=m-5;zz=n+8}
   if(bank===3){xx=m-5+5*r;zz=n+9}
   const ty=H+1.38+(bank%2)*.45;
   box(xx-2,H,zz-2,xx+2,ty,zz+2,16.125,steel,11.125,white);
   rooftop(xx,zz,2,2,ty,H);
 }
 `);
 after(873,`if(!districtBake)streetProp(x,z,r,r,y+4.37+r*1.62,y);`);
 after(888,`rooftop(x,z,r,r,y+h,y);`);
 after(895,`streetProp(x,z,1.58,1.58,y+35.7,y);`);
 after(900,`rooftop(x,z,r*.82,r*.82,Y+6.8,Y);`);
 after(907,`streetProp(x,z,.7,.7,y+57,y+31);`);
 after(908,`
 for(let j=0;j<8;j++){let r=15-j*.81;rooftop(x,z,r,r,y+(j+1)*8.5,y+j*8.5)}
 streetProp(x,z,1.05,1.05,y+104,y+68);
 `);
 // Replace duplicate tapered pier slabs. Keep the central shipping lanes open.
 replace(1667,1670,`
 if(i===9||i===14)for(let j=1;j<7;j++){
   let a=j*65*m,b=(i===9?648:1080),end=b+(i===9?31:-31);
   if(abs(abs(a)-212)<25)continue;
   box(a,.03,Math.min(b,end),a+15,2,Math.max(b,end),16,steel,11,white);
   rooftop(a+7.5,(b+end)*.5,7.5,15.5,2,0);
   for(let s of [1,14])for(let v of [3,14,27])cylinder(a+s,2,b+(i===9?v:-v),.29,.41,ink,8)
 }
 `);
 replace(1071,1072,`
 for(let span of [-212,0,212]){
  let W=span?8:12,H=span?11:12;
  registerVolume(span,864,W,216,H,H-1.5,'deck');
  for(let z of [720,936]){
    for(let side of [-1,1]){
      let x=span+side*W;
      registerVolume(x,z,2.02,span?4.05:3.26,span?77:102,0,'column');
      if(!span)streetProp(x,z,3.4,5,7)
    }
    for(let y of (span?[52,58,68]:[71,79,90]))registerVolume(span,z,W,2.18,y+2.18,y,'lintel');
  }
  for(let s of [-1,1]){
    let x=span+W*s;
    streetProp(x,864,span?.58:.55,216,H+1,span?9:7);
    for(let z=648;z<1080;z+=3){
      let a=span?(z<720?22+(z-648)*.73:z>936?22+(1080-z)*.368:20+55*((z-828)/108)**2):
        z<720?25+(z-648)*1.04:z>936?25+(1080-z)*.52:31+68*((z-828)/108)**2;
      let next=z+3;
      let b=span?(next<720?22+(next-648)*.73:next>936?22+(1080-next)*.368:20+55*((next-828)/108)**2):
        next<720?25+(next-648)*1.04:next>936?25+(1080-next)*.52:31+68*((next-828)/108)**2;
      registerVolume(x,z+1.5,.28,1.5,Math.max(a,b)+.22,Math.min(a,b)-.22,'cable');
      if(z%(span?9:6)===0)streetProp(x,z,.096,.096,a,H+1);
    }
  }
 }
 `);

 // Inner avenue stores, foyer depth and covered entrances. Every rigid addition
 // has a corresponding collision volume, kept out of the jumping guide graph.
 after(925,`streetProp(X,z,.18,.18,4.7);`);
 after(940,`streetProp(X,r,.33,.33,1.17);`);
 replace(942,969,`// Pedestrians are rendered from the local crowd pool in streetFleet.`);
 after(974,`streetProp(x-s*.33,(a+b)/2,.38,(b-a)/2,4.63);`);
 after(982,`
 let center=u+(v-u)*.62,ux=e-s*.18;
 for(let offset of [-1.25,0,1.25]){
   box(ux-.129,.17,center+offset-.052,ux+.129,3.21,center+offset+.052,16,steel)
 }
 for(let side of [-1,1]){
    let mid=center+side*.63;
    panel(ux-s*.028,mid-.568,mid+.568,.23,2.89,s,26,ink);
    box(ux-.15,.23,mid-.596,ux+.15,.43,mid+.596,16,brass);
    box(ux-.156,1.07,center+side*.17-.023,ux+.156,1.7,center+side*.17+.023,16,brass)
 }
 box(ux-.24,3.1,center-1.48,ux+.24,3.29,center+1.48,16,steel);
 let cloth=shop===0?[.78,.058,.081]:shop===1?[.13,.322,.45]:shop===2?[.07,.392,.238]:[.71,.274,.11];
 let lip=e-s*1.41;
 face([e,4.26,u],[e,4.26,v],[lip,3.68,v],[lip,3.68,u],16,cloth);
 face([lip,3.44,u],[lip,3.44,v],[lip,3.69,v],[lip,3.69,u],16,cloth);
 for(let end of [u,v]){
   face([e,4.26,end],[lip,3.68,end],[e,3.53,end],[e,3.53,end],16,cloth);
   beam([e-s*.1,3.21,end],[lip,3.51,end],.038,ink)
 }
 panel(lip-s*.012,u,v,3.469,.051,s,16,[.99,.853,.61]);
 box(ux-.26,3.36,center-1.46,ux+.26,3.43,center+1.46,46,lamp);
 streetProp((lip+e)*.5,(u+v)/2,.72,(v-u)/2,4.27,3.43);
 `);
 replace(983,987,`
 let sign=[17,23,19,20][shop];
 panel(e-s*.38,u+.32,v-.32,4.54,2.33,s,sign);
 box(e-.58,4.28,u,e+.58,4.54,v,16,steel);
 box(e-.31,6.9,u,e+.31,7.16,v,16,steel);
 streetProp(e,(u+v)/2,.53,(v-u)/2,7.16,4.28);
 `);
 after(992,`streetProp(pole,t,.14,.14,8.12);streetProp(s*11.36,t,1.85,.14,8.72,7.77);`);
 after(997,`streetProp(pole,d,.14,.14,6.34);streetProp(s*9.1,d,4.28,.14,6.12,5.96);`);
 replace(1003,1003,`
   for(let j=0;j<3;j++)box(l-.128,4.76+.385*j,d-.25,l+.128,5.01+.385*j,d-.22,16,coal);
   box(l-.128,4.76,d-.258,l+.128,5.01,d-.246,49,safeSignal());
   streetProp(l,d,.316,.25,6.01,4.59)
 `.replace('safeSignal()','[.2,1.15,.83]'));
 after(1011,`streetProp(X,t+4.32,.87,4.32,h+1.11,h);`);
 after(1624,`streetProp(r,mid,.46,size*.5+.49,y+size+.45,y-.43);`);
 after(1596,`
 if(l>0){
  let u=g-s*.17;
  for(let f=-1;f<=1;f++){
   let q1=mix(a,b,(f+1)/3)+.13,q2=mix(a,b,(f+2)/3)-.13;
   panel(u,q1,q2,.14,4.68,s,30+abs(i+l+f)%4);
   box(u-.17,.05,q1-.19,u+.17,5.31,q1+.19,16,coal);
  }
  box(u-.41,4.82,a,u+.41,5.13,b,16,steel);
  streetProp(u,n,.41,(b-a)/2,5.13,4.82);
  let y=5.14;
  for(let v of [a-.16,b+.16]){
    for(let shop=0;shop<4;shop++){
      let t=mix(x,X,shop/4),u=mix(x,X,(shop+1)/4);
      showFace(v<a?t:u,v,v<a?u:t,v,.08,y-.08,30+abs(l+i+s+shop)%4)
    }
    box(x,y,v-.22,X,y+.21,v+.22,16,steel)
  }
 }
 `);
 // Keep lighting warm at ground level and make outer-block materials vary by district.
 replace(1123,1123,`
 let value=.85+rand(20)*.24;
 let color=kind<2?(x>550?[1.08,.881,.765]:x<0?[1,.892,.76]:[.935,.93,.975]):
   (z>1080?[.91,.99,1.09]:[.885,1,1.04]);
 color=color.map(t=>t*value);
 `);
 replace(1140,1141,`
 for(let m=0;m<4;m++){
   let start=a+s*w*(1-m/2),end=start-w*.5*s;
   let door=obj.arch===91?96:obj.arch===92&&m%2?97:30+abs(3*i+17*j+m+s)%4;
   showFace(start,F,end,F,.18,4.94,door)
 }
 box(a-w,5.12,F-.34,a+w,5.42,F+.34,16,ink);
 for(let dx of [-1,0,1])box(a+dx*w*.5-.13,0,F-.16,a+dx*w*.5+.13,5.13,F+.16,16,steel);
 `);
 replace(1143,1143,`
 if(obj.arch!==91)for(let m=0;m<2;m++)panel(r,B+d*(m-1)*.5,B+d*m*.5,.18,5.19,-s,obj.arch===92&&m?97:30+(abs(j*3+u+i+m)%4));
 if(obj.arch===91&&u===1)for(let m=0;m<3;m++)panel(r,b+d*(m*2/3-1),b+d*((m+1)*2/3-1),.18,5.22,-s,96);
 `);
 after(1155,`
 let rw=cap?cap.w:w,rd=cap?cap.d:d;
 for(let s of [-1,1]){
   box(a-rw,H,b+s*(rd-.13)-.13,a+rw,H+.54,b+s*(rd-.13)+.13,16,trim,16,steel);
   box(a+s*(rw-.13)-.13,H,b-rd,a+s*(rw-.13)+.13,H+.54,b+rd,16,trim,16,steel);
 }
 `);
 after(1081,`
 if(type==='park'){
  for(let k=0;k<19;k++){
    let tx=x+(k%2?1:-1)*(14+rand(k+7)*13),tz=z+rand(k+55)*54-27;
    streetProp(tx,tz,.21,.21,(4+rand(k+67)*6)*.77)
  }
 }
   if(type==='water'&&onPier(x,z,j))rooftop(x,z,34,8,.46,0);
 `);
 after(1092,`
 let cap=obj.tier,H=cap?cap.h:height,rw=cap?cap.w:lot.w,rd=cap?cap.d:lot.d;
 for(let s of [-1,1]){
   streetProp(x+s*25.5,z,.14,.14,6.51);
   streetProp(lot.x,lot.z+s*(rd-.13),rw,.129,H+.54,H);
   streetProp(lot.x+s*(rw-.13),lot.z,.129,rd,H+.54,H)
 }
 if(!cap&&rand(32)>.46)streetProp(lot.x-8,z+6,2.36,2.36,H+8.2,H);
 else for(let s of [-1,1])rooftop(lot.x+s*6,z-6,2,2,H+1.16,H);
 if(cap&&height>166)streetProp(x,z,.84,.84,H+19.5,H);
 `);
 // Short-range occlusion excludes neighborhoods behind the camera without dropping steep dives.
 replace(1163,1163,`
 if(dist>range+75||a.pitch<.37&&z*dz+555*abs(dx)-a.x*dx< -134)continue;
 `);
 replace(1170,1170,`
 if(d>range+169||a.pitch<.52&&x*dx+z*dz< -194)continue;
 `);

 // Localized signal cycles move complete platoons from stop line to stop line.
 // Poses are shared by rendering and collision.
 replace(1970,1971,`sideWalkLight(x,j,s)`);
 replace(1975,2027,`
 const gridTraffic=new Map();
 function avenueX(i){return i?streetX(i):0}
 for(let i=-35;i<=35;i++)for(let j=-39;j<39;j++){
   let x=avenueX(i),z=j*72,n=avenueX(i+1),block=[];
   let park=abs(x)<212&&z>=-1224&&z<-432;
   let river=waterAt(x-4,z+36)||waterAt(x+4,z+36),overpass=z>=648&&z<1080&&(!x||abs(x)===212);
   if(!park&&!gardenCell(x,z+36)&&abs(x-avenueSpine(z+36))>15&&(!river||overpass)){
     block.push({x,z:z+36,axis:0,i,j,span:72,sidewalk:x!==0&&!(overpass&&j>=8&&j<16)})
   }
   let mid=(x+n)*.5,span=crossLink(mid,z);
   if((span||!waterAt(mid,z+4)&&!waterAt(mid,z-4))&&j!==-39&&!gardenCell(mid,z)&&abs(mid-avenueSpine(z))>14&&!(abs(mid)<212&&z>=-1224&&z<-432)){
     block.push({x:mid,z,axis:1,i,j,span:n-x,sidewalk:!span})
   }
   if(block.length){
     gridTraffic.set(cellId(i,j),block);
     for(let b of block)if(b.sidewalk){
       furnishBlock(b);
       for(let side of [-1,1])for(let d of [-18,17]){
         streetProp(b.x+(b.axis?d:side*5.7),b.z+(b.axis?-side*5.7:d),.128,.128,5.78)
       }
     }
   }
 }
 function trafficNear(x,z,range){
   let base=route?0:z-localRow(z),I=Math.round(x/68),J=Math.round((z-base)/72);
   let n=Math.ceil((range+62)/68);
   if(I===trafficLocal.I&&J===trafficLocal.J&&n===trafficLocal.n)return trafficLocal.list;
   let slots=n<2?trafficSmall:trafficWide;
   if(slots.I===I&&slots.J===J&&slots.n===n)return slots.list;
   let list=slots.list;list.length=0;
   for(let a=I-n;a<=I+n;a++)for(let b=J-n;b<=J+n;b++){
      let cell=gridTraffic.get(cellId(a,b));if(cell)for(let lane of cell)list.push(lane)
   }
   slots.I=I;slots.J=J;slots.n=n;
   return list
 }
 const trafficSmall={list:[]},trafficWide={list:[]},trafficLocal={};
 function sideCars(x,z,t,range,fn){
   // Cars follow the same piecewise diagonal as the pavement. Sample only
   // the lane slots near the camera or player, with a stable ID per vehicle.
   if(route&&x>-1060-range&&x<500+range){
     for(const dir of [-1,1])for(let lane=0;lane<2;lane++){
       const v=lane?8.4:11.6,gap=lane?45:34;
       const off=t*dir*v+dir*17+lane*13;
       const first=Math.ceil((z-range-off)/gap),last=floor((z+range-off)/gap);
       for(let n=first;n<=last;n++){
         const Z=n*gap+off;
         if(!(Z> -2298&&Z< -14||Z>1446&&Z<2802))continue;
         const X=avenueSpine(Z)+dir*(lane?6.1:2.12);
         if(abs(x-X)>range)continue;
         const slope=(avenueSpine(Z+2)-avenueSpine(Z-2))*.25;
         const id=floor(hashCity(n,dir,lane+18)*100);
         const key=30000000+4*n+2*lane+(dir+1)/2;
         fn(X,Z,0,dir,id%3===0?0:1+id%5,v,.106,key,id,slope)
       }
     }
   }
   let cycle=(t+1.5)/20,epoch=floor(cycle),phase=(cycle-epoch)*20;
   let base=route?0:z-localRow(z);
   for(let b of trafficNear(x,z,range)){
     let axis=b.axis,main=!axis&&!b.i;
     if(!route&&(main||axis&&abs(b.x)<60))continue;
     if(abs(b.x-x)>range+65||abs(b.z+base-z)>range+65)continue;
     let lanes=main?3:1;
     for(let sign=-1;sign<=1;sign+=2)for(let q=0;q<lanes;q++){
       let ordinal=(axis?b.i:b.j)-epoch*sign;
       let seedHash=hashCity(ordinal,axis?b.j:b.i,9*q+sign*3+axis);
       let slot=main?2:1;
       for(let row=0;row<slot;row++){
         let stop=(axis?19:12.9)+row*8.45;
         let u=clamp((phase-axis*10-.24*row-q*.13-.184*(sign+1))/8.09);
         let easing=u*u*(3-2*u);
         let d=(easing-.5)*b.span*sign-stop*sign,lat=(main?[2.28,6.15,10.14][q]:2.48)*sign;
         let X=b.x+(axis?d:lat),Z=b.z+base+(axis?-lat:d);
         if(abs(X-x)>range||abs(Z-z)>range)continue;
         let localZ=route?Z:Z-base;
         if(abs(X)>cityBounds.x-6||abs(localZ)>cityBounds.z-6)continue;
         const bridge=localZ>648&&localZ<1080&&(abs(X)<12||abs(abs(X)-212)<8);
         if(!bridge&&waterAt(X,localZ)&&!crossLink(X,localZ))continue;
         if(route&&(gardenCell(X,localZ)||abs(X-avenueSpine(localZ))<11))continue;
         if(localZ>=-1224&&localZ< -432&&abs(X)<207)continue;
         let id=floor(seedHash*120+row*47)%120;
         if(!main&&id%5===0)continue;
         let type=main&&q===2?0:main?[1,2,3,5,0,2,1][id%7]:id%11<4?0:1+id%5;
         let speed=6*u*(1-u)*b.span/8.09;
         let midX=axis?X:b.x,level=axis?(crossLink(X,localZ)?.11:0):roadHeight(midX,localZ);
         let key=((ordinal*83+(axis?b.j:b.i))*100+axis*40+q*4+row)*2+(sign+1)*.5;
         fn(X,Z,axis,sign,type,speed,level,key,id)
       }
     }
   }
 }
 
 ${read('citizens.js')}
 function drawCrowd(a,t,b,base,place){
   if(b.j>=8&&b.j<16&&abs(b.i)<=3||a.y>105)return;
   let main=!b.axis&&b.i===0,hub=main&&b.j>=0&&b.j<=6;
   if(a.y>62&&(!main||b.j!==1))return;
   const k=b.axis?2:hub?(tier?9:6):main?5:3,curb=main?15.03:8.43;
   if(meter.load&& !hub && Math.hypot(a.x-b.x,a.z-b.z-base)>82-13*meter.load)return;
   const yaw=sin(a.yaw),pitch=cos(a.yaw);
   let drawOne=(X,Z,s,axis,n,H,speed)=>{
     let dx=X-a.x,dz=Z-a.z,d=dx*yaw+dz*pitch;
     if(d< -4||abs(dx*pitch-dz*yaw)>9+d*1.45||dx*dx+dz*dz>6241)return;
     let gap=99;
     if(route&&p.y<4.8){
       let u=X-route.x,v=Z-route.z;
       gap=Math.hypot(u,v);
       if(gap<4.3){
         let alarm=clamp((p.v+abs(p.vy)-2)/10),f=clamp(1-gap/4.3);
         let step=(.32+alarm*.87)*f;
         let away=axis?v:u;
         if(axis)Z+=(away<0?-1:1)*step;
         else X+=(away<0?-1:1)*step;
         if(gap<2.7&&alarm>.43) s=(axis?u:v)<0?-1:1;
       }
     }
     const near=dx*dx+dz*dz+a.y*a.y<(tier?729:256);
     uf(world,'rotation',speed?t*clamp(speed*4.37,5,10)+n*2.11:-.12);
     place(citizenModels[abs(n)%citizenModels.length][+near],X,Z,axis,s,H)
   };
   if(main&&b.j===1)plazaCrowd(t,base,drawOne);
   for(let side of [-1,1])for(let j=0;j<k;j++){
     const id=b.j*31+b.i*11+j*5+(side>0?9:0)+b.axis*7;
     const path=b.axis?38:50,period=path*(1.22+hashCity(b.i,b.j,side)*.23);
     const u=(t/period+(j+hashCity(b.i,b.j,side*12+b.axis)*.7)/k)%1;
     const v=(.5-abs(2*u-1))*path;
     const lane=.53*clamp(sin(u*2*PI)*5,-1,1)+.096*sin(j+side);
     const X=b.x+(b.axis?v:side*(curb+lane)),Z=b.z+base+(b.axis?side*(8.62+lane):v);
     if(waterAt(X,Z-base)&&!crossLink(X,Z-base))continue;
     const h=route?pavementAt(X,Z):main?.16:0;
     drawOne(X,Z,u<.5?1:-1,b.axis,id,h+.012,2*path/period)
   }
   if(b.axis||b.j<=-39||waterAt(b.x,b.z-30)||hashCity(b.i,b.j,79)<.36&&!main)return;
   // Cross only in the protected half-cycle at the marked crossing.
   let pass=(t+1.5)/20,stage=(pass%1)*20;
   let s=(floor(pass)+b.j+b.i)%2===0?1:-1;
   let c=clamp((stage-10.1)/9.59);
   if(c>0&&c<1){
     let width=curb-.54;
     let Z=b.z+base-28.9;
     drawOne(b.x+(2*c-1)*width*s,Z,s,1,b.j+5*sideIndex(b.i),.019,2*width/9.59)
   }
 }
 function sideIndex(i){return i<0?-i:i}
 function streetFleet(a,t){
   let base=route?0:a.z-localRow(a.z),range=[63,98,132][tier],yaw=sin(a.yaw),pitch=cos(a.yaw);
   if(a.y>152)return;
   const place=(model,x,z,axis,s=1,y=0)=>{
     uf(world,'carPose',x,y,z,s);uf(world,'azimuth',axis);draw(model.b,model.n,0)
   };
   for(let b of trafficNear(a.x,a.z,range)){
     let x=b.x-a.x,z=b.z+base-a.z;
     if(abs(x)>range+40||abs(z)>range+40||x*yaw+z*pitch< -46)continue;
     if(b.sidewalk){
       place(crossRoad,b.x,b.z+base,b.axis);
       if(b.furniture&&abs(x)<73&&abs(z)<83&&a.y<53)place(b.furniture,b.x,b.z+base,b.axis);
     }
     if(abs(x)<89&&abs(z)<109)drawCrowd(a,t,b,base,place)
   }
   uf(world,'rotation',0);
   sideCars(a.x,a.z,t,range,(x,z,axis,s,type,v,level,key,id,slope)=>{
     let d=(x-a.x)*yaw+(z-a.z)*pitch;
     let gap=Math.hypot(x-a.x,z-a.z,a.y-level);
     if(d< -5||abs((x-a.x)*pitch-(z-a.z)*yaw)>15+d*1.88)return;
     let grade=level>0&&(z>576&&z<648||z>1080&&z<1152)?(z<648?1:-1)*(abs(x)<12?.165:.152):0;
     uf(world,'heading',sin(grade),cos(grade));
     uf(world,'rotation',v>0?t*29:0);
     place(models[type][gap<24?0:gap<49?1:2],x,z,slope==null?axis:Math.atan(slope)*2/PI,s,level)
   });
   uf(world,'heading',0,1);uf(world,'carPose',0,0,0,0);uf(world,'azimuth',0)
 }
 `);
 replace(453,453,` if(azimuth!=0.){float a=azimuth*1.57079633;m.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*m.xz;}`);
 replace(2188,2188,`if(!route)for(let car of cars){`);

 // Collision and rendering consume the same sampled traffic poses. A low hood,
 // a cabin and the sloped deck are distinct supports, with no teleport on wrap.
 replace(2081,2103,`
 function contactCar(type,x,z,speed){
   const hit=type==='impact';
   p.vehicleHit=type;p.vehicleAt=elapsed;
   p.shock=Math.max(p.shock||0,hit?.16:type==='roof'?.076:.032);
   if(hit){
     p.vy=Math.max(p.vy,clamp(speed*.49,5,10.8));ground=false;
     p.jumpAt=p.vault=elapsed;airJump=true;
   }
   carDialogue(type)
 }
 const carShape=[[.94,2.37,1.53],[.94,2.41,1.57],[1.01,2.64,2.02],[.94,2.34,1.48],[.94,2.37,1.53],[.94,2.41,1.57]];
 function vehicles(dt,oldy){
   if(!route||arc||watching||call)return;
   let r=route,count=0,objects=r.dynamic||(r.dynamic=[]),pool=r.streetPool||(r.streetPool=[]);
   function part(x,z,w,d,base,h,key,rootX,rootZ,vx,vz,boat=false){
     let o=pool[count]??={};
     o.x=x;o.z=z;o.w=w;o.d=d;o.h=h;o.base=base;
     o.key=key;o.rootX=rootX;o.rootZ=rootZ;o.vx=vx;o.vz=vz;o.boat=boat;
     objects[count++]=o
   }
   sideCars(r.x,r.z,time,14,(x,z,axis,s,type,v,h,key,id,slope)=>{
     let [w,l,H]=carShape[type],vx=axis?v*s:0,vz=axis?0:v*s,d=type===2?-.72:-.39;
     if(slope!=null){
       const c=1/Math.hypot(slope,1),a=slope*c;
       // Use overlapping short boxes so the rotated hood follows its lane.
       for(let j=-1;j<=1;j++){
         const q=j*l*.63;
         part(x+a*q,z+c*q,c*w+abs(a)*l*.37,c*l*.37+abs(a)*w,h,h+H*(j?.63:1),key,x,z,slope*vz,vz)
       }
       return
     }
     part(x,z,axis?l:w,axis?w:l,h,h+H*.63,key,x,z,vx,vz);
     let a=l*(type===2?.63:.51);
     part(x+(axis?d*s:0),z+(axis?0:d*s),axis?a:w*.91,axis?w*.91:a,h+.48*H,h+H,key,x,z,vx,vz)
   });
   if(r.z>647&&r.z<1082)eachFerry(r.z,time,(j,x,y,z,s,L,W,v)=>{
     if(abs(x-r.x)>L+12||abs(z-r.z)>W+11)return;
     function deck(offset,width,depth,base,h,dz=0){
       part(x+offset*s,z+dz,width,depth,base+y,h+y,1e8+j,x,z,s*v,0,true)
     }
     deck(-.165*L,.83*L,W,0,1.94);
     deck(.794*L,.136*L,W*.72,0,2.09);
     deck(.963*L,.036*L,W*.29,0,2.17);
     deck(-.076*L,.75*L,W*.762,1.86,4.19);
     deck(.329*L,.288*L,2.64,4.13,6.52);
     deck(.29*L,.11,.11,6.5,8.2);
     for(let side of [-1,1])deck(-.76*L,.43,.43,4.12,6.1,side*1.58)
   });
   objects.length=count;
   // Transfer the platform displacement exactly once. A changing simulation
   // origin or a wrapped vessel cannot carry the character across the map.
   if(r.rideKey!=null){
     let ride=objects.find(o=>o.key===r.rideKey);
     if(ride){
       let x=ride.rootX-r.rideX,z=ride.rootZ-r.rideZ;
       if(abs(x)+abs(z)<1.8){
         if(p.vy<=.3){r.x+=x;r.z+=z}
         else if(!rope){r.dx+=ride.vx*.63;r.dz+=ride.vz*.63}
       }
     }
   }
   let support=null,hit=null,normalSpeed=0,hitType='';
   for(let o of objects){
     let x=r.x-o.x,z=r.z-o.z;
     let dX=o.w+.31-abs(x),dZ=o.d+.31-abs(z);
     if(dX<=0||dZ<=0||p.y+.83<o.base||p.y>o.h+1.15)continue;
     let riding=r.rideKey===o.key;
     if(oldy>=o.h+1-(riding?.19:.074)&&p.vy<=.24&&p.y<=o.h+1.12){
       if(!support||o.h>support.h)support=o;
       continue
     }
     if(p.y>=o.h+.99)continue;
     let s=dX<dZ?(x<0?-1:1):(z<0?-1:1);
     let speed=Math.max(0,-s*(dX<dZ?r.dx-o.vx:r.dz-o.vz));
     let reflect=s*speed*(o.boat?1:1.13);
     if(dX<dZ){r.x+=s*dX;r.dx+=reflect}else{r.z+=s*dZ;r.dz+=reflect}
     if(!o.boat&&speed>normalSpeed&&!riding){
       normalSpeed=speed;hit=o;hitType=speed>6.4?'impact':'brush'
     }
   }
   if(hit&&elapsed-(r.contactTime??-5)>.76){
     contactCar(hitType,hit.x,hit.z,normalSpeed);r.contactTime=elapsed
   }
   if(support&&p.vy<=.24){
     if(r.rideKey!==support.key&&elapsed-(r.contactTime??-5)>.76){
       if(!support.boat)contactCar('roof',support.x,support.z,abs(p.vy));
       r.contactTime=elapsed
     }
     r.carried=ground=true;p.clearance=0;p.y=support.h+1;p.vy=0;
     r.rideKey=support.key;r.rideX=support.rootX;r.rideZ=support.rootZ;
   }else r.rideKey=null
 }
 `);
 // Lower running lights enough to clear the smaller side spans, trim the wheelhouse,
 // and add life rings and rubbing strakes visible from the side decks.
 replace(2167,2168,`
 cylinder(.29*L,6.51,0,.108,1.49,steel);cylinder(.29*L,8,0,.16,.16,lamp);
 box(.29*L-.08,7.54,-1.27,.29*L+.08,7.68,1.27,16,fog);
 for(let side of [-1,1]){
  for(let u of [-.575,-.098,.436]){
   let R=.388,T=.218;
   let ring=(a,r)=>[L*u+cos(a)*r,3.02+sin(a)*r,W*.763*side];
   for(let n=0;n<16;n++){
    let a=n*PI/8,b=(n+1)*PI/8;
    face(ring(a,R),ring(b,R),ring(b,T),ring(a,T),16,n%4===0?fog:[1,.264,.081])
   }
  }
  for(let j=0;j<5;j++){
   let x=L*(-.69+j*.275);
   box(x-.14,.61,W*side-.11,x+.14,1.83,W*side+.11,16,ink)
  }
 }
 `);
 replace(2176,2185,`
 function eachFerry(viewZ,t,visit){
   for(let j=0;j<6;j++){
     let s=j%2?1:-1,z=691+j*66;
     if(!route)z=viewZ+wrap(z-viewZ+720)-720;
     if(abs(z-viewZ)>485)continue;
     let speed=route?6+j*.32:5.9+j*.83;
     let x=((t*speed+333+j*127)%750-375)*s;
     if(route){
       // Reverse at the quay, within the width of this shipping channel.
       const reach=[520,719,1300,1300,719,520][j];
       const leg=(t*speed+reach-438+j*478)%(4*reach);
       x=(reach-abs(leg-2*reach))*s;if(leg>=2*reach)s=-s
     }
     let y=.037*sin(1.8*t+j),big=(j+1)%2;
     visit(j,x,y,z,s,big?14.7:10.5,big?4.6:3.28,speed);
   }
 }
 function riverTraffic(a,t){
   eachFerry(a.z,t,(j,x,y,z,s,L,W)=>{
     if(abs(x-a.x)>483)return;
     let o=ferries[(j+1)%2];
     uf(world,'carPose',x,y,z,s);uf(world,'heading',sin(.009*sin(t+j)),cos(.009*sin(t+j)));draw(o.b,o.n,0);
   });
   uf(world,'heading',0,1);uf(world,'carPose',0,0,0,0)
 }
 `);
};
//more
