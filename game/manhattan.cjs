// Free flight keeps the supplied metre grid. The southbound launch avenue runs
// toward the East River. Ground geometry, steering, and heading-up radar use
// that original basis. The larger map turns it half a turn to face north.
module.exports=(replace,after,read,at)=>{
 replace(1039,1042,`
 const marks=[
  [0,-1480,'Harlem'],[828,-985,'Upper West Side'],[-832,-979,'Upper East Side'],
  [928,-426,'Hell’s Kitchen'],[-941,-426,'Midtown East'],
  [997,19,'Hudson Yards'],[-825,179,'Murray Hill'],
  [937,349,'Chelsea'],[-884,495,'East Village'],
  [188,467,'Financial District'],[27,-222,'Midtown'],[-320,212,'Gramercy'],
  [-1120,1280,'Navy Yard'],[-326,1503,'Downtown Brooklyn'],[897,1388,'Brooklyn Heights'],
  [0,-2160,'Washington Heights'],[-1120,-1860,'East Harlem'],[988,-1780,'Morningside Heights'],
  [-2080,-1260,'Astoria'],[-1950,-168,'Long Island City'],[-1900,690,'Greenpoint'],
  [-1900,1310,'Williamsburg'],[-1660,2100,'Bed-Stuy'],[-420,2078,'Fort Greene'],
  [740,2110,'Cobble Hill'],[2010,-1210,'Weehawken'],[2020,-224,'Hoboken'],[1910,1180,'Jersey City']
 ];
 const cityPlaces=[
  [-37,108,'Times Square','Broadway'],[110,252,'Empire State','Midtown'],
  [-110,180,'Chrysler Building','Midtown East'],[244,469,'One World Trade','Lower Manhattan'],
  [0,-676,'Central Park','Fountain terrace'],[0,828,'Brooklyn Bridge','East River'],
  [-179,1188,'DUMBO','Brooklyn'],[1015,-21,'Hudson Yards','West Side'],
  [0,0,'Launch deck','Midtown'],[-1912,-1305,'Elevated train','Queens'],
  [0,-978,'Bow Bridge','Central Park'],[348,-1590,'Harlem','Uptown'],
  [-892,1082,'Brick lofts','Brooklyn Navy Yard']
 ];
 function setLandmark(id,x,z){cityPlaces[id][0]=x;cityPlaces[id][1]=z}
 `);

 // An unbroken Central Park. Use one seeded tree list for both the physics
 // grid and both levels of detail. Keep lake and walking trails open.
 after(1080,"if(park)type='greenway';");
 after(1081,`
 if(type==='greenway'){
   obj.trees=[];
   for(let a=0;a<22;a++){
     const tx=x+rand(a+40)*62-31,tz=z+rand(a+90)*66-33,h=4.8+rand(a+145)*8;
     const u=Math.hypot(tx/118,(tz+859)/170);
     if(u<1.17||abs(tx)<10||Math.hypot(tx,tz+655)<21||abs(abs(tx)-166)<7||abs(tz+660)<6||abs(tz+1071)<7)continue;
     obj.trees.push([tx,tz,h,rand(a+182)]);
     streetProp(tx,tz,.21,.21,h*.72)
   }
 }
 `);
 after(1120,`
 if(type==='greenway'){
    face([X,.035,z-36],[U,.035,z-36],[U,.035,z+36],[X,.035,z+36],67,white);
    for(const [u,v,h,b] of obj.trees){
      const leaf=b<.16?[.81,.328,.083]:b<.32?[.47,.202,.113]:[.18+.17*b,.37+.12*b,.16];
      if(rich)cylinder(u,0,v,.207,h*.72,wood,5,.13);
      canopy(u,h*.71,v,h*.379,leaf,rich?4:2);
    }
    return
 }
 `);
 after(678,`
 if(k==67.){
   vec2 p=wp.xz;
   float dash=sin(.083*p.x+.041*p.y)+.45*sin(.21*p.y-.12*p.x);
   vec2 v=vec2(p.x/118.,(p.y+859.)/170.);
   float lake=length(v)+.064*sin(p.y*.043)+.038*sin(.057*p.x);
   float walks=min(abs(abs(p.x)-166.-2.*sin(.025*p.y)),min(abs(p.y+660.),abs(p.y+1071.)));
   walks=min(walks,max(abs(p.x),140.-abs(p.y+859.)));
   float path=1.-smoothstep(2.4,3.,min(walks,abs(lake-1.09)*118.));
   c=mix(vec3(.16,.35,.205)+.024*dash,vec3(.67,.51,.36),path);
   // Keep the broken reflections wide enough to read from a moving camera.
   float breeze=clock*.6;
   float ripple=sin(3.7*p.y+1.6*dash+breeze)+.59*sin(1.1*p.x+4.2*p.y-breeze);
   ripple+=sin(p.y*8.9+.69*p.x+breeze*1.3)*.34;
   float glint=smoothstep(1.27,1.84,ripple)*(1.-smoothstep(28.,126.,d));
   float light=.47-.16*v.y+.088*dash+.066*ripple-.31*smoothstep(.78,1.,lake);
   vec3 water=mix(vec3(.041,.194,.183),dusk?vec3(.88,.51,.46):vec3(.43,.658,.72),clamp(light,.02,1.));
   water+=vec3(.19,.22,.21)*glint;
   water+=vec3(.12,.13,.058)*smoothstep(.959,.997,lake);
   c=mix(water,c,smoothstep(.989,1.,lake));
   c*=day?.66+.34*sun:night?.43:.68;
 }
 `);

 // Keep the original random stream and plot widths when moving the spires.
 replace(1565,1565,`let landmark=l===1&&i===2&&s<0?1:l===1&&i===3&&s>0?0:l===1&&i===16&&s>0?3:l===2&&i===17&&s<0?4:-1;
 if(l===3&&s>0&&i===6){landmark=2;rnd()}`);
 replace(1566,1566,`if(landmark>=0){
   H=[174,165,172,108,124][landmark];kind=landmark===2?2:0;
   if(landmark<3)setLandmark(landmark+1,m,n);
   if(landmark===4)setLandmark(6,m,n)
 }
 if(!l&&i===1&&s<0)setLandmark(0,38,94);
 `);
 // Lighting on all four setbacks, instead of only the front.
 after(891,`
   for(let s of [-1,1]){
     face([x+s*(r+.03),y,z-r],[x+s*(r+.03),y,z+r],[x+s*(r+.03),y+h,z+r],[x+s*(r+.03),y+h,z-r],71,[.77,.54,.39]);
     box(x-r-.05,y+h-.57,z+s*r-.09,x+r+.05,y+h-.23,z+s*r+.09,46,[.99,.59,.20]);
   }
 `);
 after(678,`
 if(k==71.){
   float bar=smoothstep(.41,.45,abs(fract(q.x*8.)-.5));
   float lit=.52+.43*q.y;
   c=mix(vec3(.105,.094,.182)+vec3(.984,.32,.083)*lit*.67,vec3(1.,.76,.42),bar);
   c*=day?.92:1.19;
 }
 `);

 // Downtown towers across the river have their own crowns. The clock tower
 // and cantilevered glass penthouse are separate from the Manhattan icons.
 after(883,`
 if(type>=3){
   let clock=type===4,h=clock?16:28,r=clock?8:11;
   box(x-r,y,z-r,x+r,y+h,z+r,clock?0:2,[1,.86,.75],16,brass);
   rooftop(x,z,r,r,y+h,y);
   if(clock){
     for(let side of [-1,1]){
       const u=z+side*(r+.05),v=x+side*(r+.05);
       face([x+side*6,y+2,u],[x-side*6,y+2,u],[x-side*6,y+14,u],[x+side*6,y+14,u],61,white);
       face([v,y+2,z-side*6],[v,y+2,z+side*6],[v,y+14,z+side*6],[v,y+14,z-side*6],61,white)
     }
   }
   for(let j=0;j<(clock?4:2);j++){
      let w=r-1.86*j-1.5,H=y+h+j*3.5;
      box(x-w,H,z-w,x+w,H+3.5,z+w,16,clock?[.196,.419,.403]:steel,16,brass);
      rooftop(x,z,w,w,H+3.5,H)
   }
   return
 }
 `);
 // The existing truss left a walk-through diagonal across the center opening.
 // Build a pointed double-sided arch with matching collision on each step.
 replace(1690,1690,`
   for(let side of [-1,1])for(let j=0;j<8;j++){
     let u=side*j*1.27,v=side*(j+1)*1.27;
     let a=70-.66*j-.135*j*j,b=70-.66*(j+1)-.135*(j+1)**2;
     for(let faceZ of [z-2.16,z+2.16]){
       face([u,a,faceZ],[v,b,faceZ],[v,71,faceZ],[u,71,faceZ],16,[.66,.437,.286]);
       beam([u,a,faceZ],[v,b,faceZ],.157,[1.13,.737,.274])
     }
     face([u,a,z-2.16],[v,b,z-2.16],[v,b,z+2.16],[u,a,z+2.16],16,steel);
     registerVolume((u+v)*.5,z,.635,2.16,71,b-.08,'lintel');
   }
 }`);
 after(1684,`streetProp(x,z+.25,.25,.25,107,102)`);

 // Midnight-blue curtain wall with eight progressively smaller plates.
 // Their widths match the roof volumes generated by neighborhood.cjs.
 replace(909,915,`
 for(let j=0;j<8;j++){
   let r=15-j*.81,lo=y+j*8.5,hi=lo+8.5;
   box(x-r,lo,z-r,x+r,hi,z+r,2,[.74,.95,1.31],16,steel);
   for(let s of [-1,1]){
     for(let a of [-1,1]){
       let X=x+s*r,Z=z+a*r;
       box(X-.09,lo,Z-.09,X+.09,hi,Z+.09,16,ice)
     }
     if(j===7)box(x-r,hi-.48,z+s*r-.035,x+r,hi,z+s*r+.035,46,lamp)
   }
 }
 cylinder(x,y+68,z,1.03,34,white,10,.25);
 cylinder(x,y+101.62,z,.31,.36,rose,8);
 `);

 // A tiny self-contained signage atlas. Screen headings and show posters are
 // authored here, so the graphics continue to work from an offline file.
 after(478,'uniform sampler2D cityPrints;');
 after(757,`
 let nyPrints;
 function nyScreens(){
   const art=document.createElement('canvas');
   art.width=art.height=2048;
   let g=art.getContext('2d');
   const tile=(n,draw)=>{
     g.save();g.translate(n%4*256,Math.floor(n/4)*256);
     g.beginPath();g.rect(0,0,256,256);g.clip();
     g.textBaseline='middle';g.textAlign='center';draw();g.restore()
   };
   const fill=(tone,x=0,y=0,w=256,h=256)=>{g.fillStyle=tone;g.fillRect(x,y,w,h)};
   function txt(t,x,y,sz,col,font='900',w=234){
     g.fillStyle=col;g.font=font+' '+sz+'px Arial';g.fillText(t,x,y,w)
   }
   function disc(x,y,r,c){g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,2*PI);g.fill()}
   const paper='#fff4d2',dark='#17162f';
   tile(0,()=>{
     let sky=g.createLinearGradient(0,0,256,256);sky.addColorStop(0,'#ffb635');sky.addColorStop(1,'#bf1253');fill(sky);
     for(let j=0;j<24;j++){
       g.save();g.translate(128,116);g.rotate(j*PI/12);
       fill('#db36592f',-8,-180,16,180);g.restore()
     }
     disc(128,116,93,dark);
     txt('BROADWAY',128,66,23,paper);
     txt('NOVA',128,118,69,'#ff5744','italic 900');
     txt('L I V E',128,160,27,paper);txt('WINTER  SEASON',128,230,15,paper)
   });
   tile(1,()=>{
     fill('#10224b');
     for(let j=0;j<9;j++){
       g.strokeStyle=j<4?'#ff5e75':'#37d1de';g.lineWidth=6;
       g.beginPath();g.ellipse(100,112,48+j*12,29+j*6,-.6,0,PI*2);g.stroke()
     }
     txt('WAVE',128,97,71,paper,'italic 900');fill('#ffda75',29,188,198,34);txt('N Y C    •    92.1',128,206,20,dark)
   });
   tile(2,()=>{
     fill('#171122');
     for(let k=0;k<3;k++){
       g.strokeStyle='#ffae26';g.lineWidth=2;g.strokeRect(6+k*5,6+k*5,244-k*10,244-k*10)
     }
     txt('THE',128,49,23,'#ffd58b');txt('ACE',128,105,92,'#ff455c');
     txt('THEATRE',128,159,36,paper);txt('✦  ON  42ND  ✦',128,204,18,'#ffd58b')
   });
   tile(3,()=>{
     fill('#ef3353');
     g.save();g.translate(128,128);g.rotate(-.16);
     for(let j=-1;j<=1;j++)txt('NEW YORK',0,j*69,62,j?dark:paper,'900',250);
     g.restore()
   });
   const names=['Broadway','W 49 ST','W 42 ST','W 34 ST','E 23 ST','Canal St'];
   names.forEach((name,j)=>tile(4+j,()=>{
     fill('#0c604a');g.strokeStyle=paper;g.lineWidth=4;g.strokeRect(6,11,244,234);
     g.scale(1,3.2);txt(name,128,42,51,paper,'700',218)
   }));
   tile(10,()=>{
     fill('#332b33');disc(128,128,114,paper);disc(128,128,107,'#fbca7c');disc(128,128,97,dark);
     for(let k=0;k<12;k++){
       g.save();g.translate(128,128);g.rotate(k*PI/6);fill(paper,-4,-90,8,14);g.restore()
     }
     g.save();g.translate(128,128);g.rotate(-PI/3);fill(paper,-5,-50,10,55);
     g.rotate(Math.PI*.67);fill('#ffe589',-4,-66,8,71);g.restore();disc(128,128,9,paper)
   });
   tile(11,()=>{
     fill('#091625');g.scale(1,2.8);fill('#ddd',11,8,234,2);
     txt('Subway',72,51,31,paper,'700',120);for(let n=0;n<3;n++){
       let x=157+36*n;disc(x,51,16,n===2?'#ac4ce5':'#f33b45');txt(['1','2','7'][n],x,52,19,'white')
     }
   });
   ['B R O A D W A Y','FOURTH  ACT','THE  METRO','NIGHT  SHIFT'].forEach((s,j)=>tile(12+j,()=>{
     fill([dark,'#ed1844','#1c2338','#fe9430'][j]);
     g.scale(1,3.5);txt(s,128,39,40,j===3?dark:paper,'900',232)
   }));
   g.drawImage(shopArt,0,1024,2048,1024);
   const t=tex(art);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   return t
 }
 `);
 after(2213,`
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,nyPrints??=nyScreens());
 gl.uniform1i(loc(world,'cityPrints'),7);`);
 after(678,`
 if(k>=51.&&k<67.){
    float i=k-51.;
    vec2 uv=(vec2(mod(i,4.),floor(i/4.))+.011+.978*q)*.25;
    c=texture2D(cityPrints,uv*.5,-.44).rgb;
    if(i<4.){
      float glow=.056*sin(q.y*16.+clock*1.1);
      c*=1.17+glow;
      if(d<41.&&detail>.5)c*=1.-.095*step(.7,fract(q.y*128.));
    }
    if(i>=4.&&i<10.)c*=day?.76+.24*sun:.85;
 }
 `);
 replace(1005,1006,`
 let sign=s>0?55:i>=1&&i<=5?55+i:55;
 face([pole-1.4,3.68,d-.19],[pole+1.4,3.68,d-.19],[pole+1.4,4.34,d-.19],[pole-1.4,4.34,d-.19],sign,white);
 face([pole+1.4,3.68,d+.19],[pole-1.4,3.68,d+.19],[pole-1.4,4.34,d+.19],[pole+1.4,4.34,d+.19],sign,white);
 streetProp(pole,d,1.4,.19,4.34,3.68);
 `);
 // Match visible panels to the registered panels in every lighting preset.
 replace(1619,1619,at(1619).replace('neonOnly=i!==3&&i!==4','neonOnly=false'));
 replace(1625,1625,`
 panel(r-s*.46,mid-size/2,mid+size/2,y,size,s,i===1?54:i<=4?73+((i*2+(s>0?0:3))%9):q);
 `);
 replace(1628,1628,`
 panel(g-s*.34,n-14,n+14,67,28,s,i===2&&s<0?54:i<=4?73+(i+(s>0?6:3))%9:4+(q-3)%4);
 streetProp(g-s*.18,n,.175,14,95,67);
 `);
 after(1635,`
 if(i>=1&&i<=4&&kind!==1){
    const top=Math.min(H-6,116),surface=a-.53;
    const sign=63+(i+(s>0?0:2))%4;
    box(x+1,top-8.62,surface,X-1,top,a+.03,16,coal);
    face([x+1.3,top-8.28,surface-.014],[X-1.3,top-8.28,surface-.014],[X-1.3,top-.34,surface-.014],[x+1.3,top-.34,surface-.014],sign,white);
    streetProp(m,a-.28,width*.5-1,.28,top,top-8.62)
 }
 if(i===2&&s<0){
   let t=b-7.5,h=7.41;
   panel(g-s*.35,t-5,t+5,h,2.4,s,62);
   streetProp(g-s*.18,t,.18,5,h+2.4,h)
 }`);

 replace(254,254,`
 <div id="cityChart" hidden><div class="citySheet">
   <div class="chartTop"><span>NEW YORK &nbsp; / &nbsp; FREE FLIGHT</span><button id="closeChart">Back to flight</button></div>
   <canvas id="atlasCity" width="1000" height="1000" aria-label="New York. North up. Select a landmark or mark any location."></canvas>
   <div id="places" aria-label="Landmarks"></div>
   <div class="chartBottom"><span id="pinText" aria-live="polite"></span><div><button id="unset">Clear</button><button id="drop">Drop here ↗</button></div></div>
 </div></div>
 `);
 after(213,`
 #cityChart{background:linear-gradient(106deg,#100e24f2,#1b1830ea);font-size:clamp(12px,1vw,15px)}
 #cityChart .citySheet{
    --chartSize:min(94vw - 230px,100dvh - 134px,860px);
    width:auto;grid-template-columns:var(--chartSize) 214px;
    grid-template-areas:"title title" "map places" "foot foot";gap:12px 16px;
 }
 #cityChart .chartTop{grid-area:title}
 #cityChart .chartBottom{grid-area:foot}
 #cityChart #places{grid-area:places;display:grid;gap:4px;max-height:var(--chartSize);overflow:auto;scrollbar-width:thin}
 #cityChart #places button{
    font:700 clamp(12px,1.9vh,16px) Arial,sans-serif;
    text-align:left;display:flex;align-items:center;gap:11px;background:#24253d;
    color:#f4f3ff;padding:6px 10px;white-space:nowrap;border:1px solid #494863;border-radius:5px
 }
 #cityChart #places button:hover,#cityChart #places button:focus-visible{background:#43435d}
 #cityChart #places button[aria-pressed=true]{background:#ffda71;color:#190e20}
 #cityChart #places b{flex:none;width:23px;height:23px;line-height:23px;text-align:center;
    font-weight:900;background:#ffc75d;color:#160e20;border-radius:50%}
 #cityChart #places [aria-pressed=true] b{background:#15152e;color:#ffda71}
 #cityChart #places small{display:block;opacity:.78;font:500 .82em Arial,sans-serif;margin-top:2px}
 #cityChart #atlasCity{grid-area:map;border-color:#716783}
 #cityChart #pinText{font-weight:500;min-width:0}
 #cityChart .chartBottom div{flex:none;white-space:nowrap}
 @media(max-height:580px) and (orientation:landscape){
   #cityChart .citySheet{--chartSize:min(95vw - 192px,100dvh - 90px);grid-template-columns:var(--chartSize) 178px;gap:6px 10px}
   #cityChart #places button{padding:6px}
 }
 @media(max-width:690px) and (min-height:580px),(orientation:portrait){
   #cityChart .citySheet{
     --chartSize:min(94vw,100dvh - 184px);
     grid-template-areas:"title" "map" "places" "foot";grid-template-columns:var(--chartSize);gap:8px
   }
   #cityChart #places{display:flex;overflow-x:auto;max-width:var(--chartSize);padding-bottom:6px}
   #cityChart #places button{padding:9px;font-size:12px}
   #cityChart button{padding:.68em}
   #cityChart .chartTop,#cityChart .chartBottom{font-size:11px}
 }
 @media(max-height:490px) and (orientation:landscape){
   #cityChart #places button{padding:3px 8px;min-height:28px}
   #cityChart #places b{height:19px;width:19px;line-height:19px}
   #cityChart #places small{display:none}
 }
 @media(orientation:portrait) and (min-height:630px){
   #cityChart .citySheet{--chartSize:min(94vw,100dvh - 262px)}
   #cityChart #places{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding-bottom:0}
   #cityChart #places button{padding:6px 5px;white-space:normal;min-height:40px;
     line-height:1.16;font-size:clamp(10px,2.8vw,13px);gap:5px}
   #cityChart #places b{height:18px;width:18px;line-height:18px}
   #cityChart #places small{display:none}
 }
 `);
 replace(1357,1358,`
 const l=chartLayer=document.createElement('canvas');l.width=l.height=2456;
 const g=l.getContext('2d');g.translate(1228,1228);g.scale(.5,-.5);`);
 replace(1360,1363,`
 rect(-2456,-2456,4912,4912,'#0c3e5b');
 for(let i=-36;i<36;i++)for(let j=-34;j<34;j++){
   const x=avenueX(i),n=avenueX(i+1),z=j*72;
   if(waterAt((x+n)*.5,z+36))continue;
   rect(x,z,n-x,72,'#26324b');
   rect(x,z,n-x,j%4===0?8:4,j%4===0?'#8994a6':'#556582');
   rect(x,z,i%5===0?7:4,72,i%5===0?'#93a1b2':'#566989');
 }
 for(const {x,z} of spans)rect(x-102,z-7,204,14,'#f3b05f');
 for(let cell of sectors)for(let o of cell.cells){
    if(o.type==='park')rect(o.x-30,o.z-30,60,60,'#327167');
    if(o.type==='water'&&onPier(o.x,o.z,o.j))rect(o.x-34,o.z-8,68,16,'#8498b0')
 }
 `);
 replace(1365,1369,`
 rect(-8,-2448,16,4896,'#ffbe69');
 rect(-212,-1224,424,792,'#245b50');
 for(let x of [-166,166])rect(x-3,-1224,6,792,'#609276');
 for(let z of [-660,-1071])rect(-212,z-3,424,6,'#609276');
 g.beginPath();
 for(let k=0;k<96;k++){
   let theta=k*PI/48,x=118*cos(theta),z=170*sin(theta);
   let r=1-.064*sin((z-859)*.043)-.038*sin(.057*x);
   g.lineTo(r*x,r*z-859)
 }
 g.closePath();g.fillStyle='#0c3e5b';g.fill();g.lineWidth=6;g.strokeStyle='#7db096';g.stroke();
 for(let b of plots)rect(b.x-b.w,b.z-b.d,b.w*2,b.d*2,b.h>138?'#7a809f':b.h>69?'#53627f':'#384962');
 for(let a of [-212,0,212])for(let z of [720,936])rect(a-14,z-6,28,12,'#b2b5c0');
 for(let s of [-1,1])for(let j=1;j<7;j++)if(abs(j*65-212)>=25){
   rect(s*j*65,648,15,31,'#897992');rect(s*j*65,1049,15,31,'#897992')
 }
 `);
 replace(1373,1375,`
 if(crossLink(x,z))return x>0?'Hudson crossing':z<0?'Queensboro Bridge':'Midtown crossing';
 if(z>=648&&z<=1080&&abs(x)<16)return 'Brooklyn Bridge';
 if(waterAt(x,z))return x>riverBank(z,1)?'Hudson River':'East River';
 if(x>riverBank(z,1)+204)return z< -750?'Weehawken':z<350?'Hoboken':'Jersey City';
 if(x< -riverBank(z,-1)-204&&z<936)return z< -780?'Astoria':z<420?'Long Island City':'Greenpoint';
 if(z<-432&&z>-1224&&abs(x)<212)return 'Central Park';
 for(let a of cityPlaces)if(Math.hypot(x-a[0],z-a[1])<59)return a[2];
 if(z>0&&z<195&&abs(x)<65)return 'Times Square';
 const nearest=marks.reduce((a,b)=>Math.hypot(b[0]-x,b[1]-z)<Math.hypot(a[0]-x,a[1]-z)?b:a);
 return nearest[2]
 `);
 // Compass and full map share one basis. Keep the small radar heading up.
 replace(1379,1379,at(1379).replace('K/1656:K/216','K/2456:K/(196+Math.min(104,p.v*1.48))'));
 replace(1380,1389,`
 c.save();c.fillStyle='#0c3e5b';c.fillRect(0,0,2*K,2*K);c.translate(K,K);
 c.rotate(full?PI:-r.theta);
 let X=full?0:r.x,Z=full?0:r.z;
 c.drawImage(initChart(),(-2456-X)*scale,(-2456+Z)*scale,4912*scale,4912*scale);
 if(!full){
   for(let [x,z] of cityPlaces){
     const u=(x-X)*scale,v=(Z-z)*scale;
     if(Math.hypot(u,v)>K-20||Math.hypot(u,v)<24)continue;
     c.fillStyle='#ffe49a';c.strokeStyle='#152437';c.lineWidth=2;
     c.beginPath();c.moveTo(u,v-7);c.lineTo(u+6,v);c.lineTo(u,v+7);c.lineTo(u-6,v);c.closePath();c.fill();c.stroke()
   }
   c.save();c.rotate(r.theta);
   const cone=c.createRadialGradient(0,0,6,0,0,K);
   cone.addColorStop(0,'#94ffff8a');cone.addColorStop(1,'#9efeff00');
   c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,K,-2.15,-.99);c.closePath();c.fill();c.restore();
   c.save();c.translate(0,K-15);c.rotate(r.theta);
   c.fillStyle='white';c.font='900 17px Arial';c.textAlign='center';
   c.strokeStyle='#112034';c.lineWidth=4;c.strokeText('N',0,6);c.fillText('N',0,6);c.restore()
 }
 `);
 after(1397,`
 if(full){
   c.save();c.translate(K,K);
   c.textAlign='center';c.lineJoin='round';c.strokeStyle='#120e25';c.lineWidth=7;
   function text(s,x,z,color='#f2e9f8',size=22){
     c.fillStyle=color;c.font='bold '+size+'px Arial';
     c.strokeText(s,-x*scale,z*scale);c.fillText(s,-x*scale,z*scale)
   }
   text('WASHINGTON HEIGHTS',0,-2150,'#ffdfb0',25);
   text('HARLEM',0,-1510);
   text('UPPER WEST SIDE',841,-934);
   text('UPPER EAST SIDE',-871,-934);
   text('CENTRAL PARK',0,-1100,'#97ffd3',19);
   text('HELL’S KITCHEN',794,-500);
   text('MIDTOWN',-24,-351,'#ffdfb0',24);
   text('MIDTOWN EAST',-866,-356);
   text('CHELSEA',941,260);
   text('EAST VILLAGE',-985,316);
   text('EAST   RIVER',-923,874,'#a5daf5');
   text('LOWER MANHATTAN',1112,524,'#ffdfb0',19);
   text('BROOKLYN HEIGHTS',907,1310,'#f2e9f8',18);
   text('NAVY YARD',-1042,1324);
   text('BROOKLYN',-86,1670,'#ffdfb0',26);
   text('WILLIAMSBURG',-1890,1030,'#f2e9f8',19);
   text('ASTORIA',-2005,-1340);
   text('QUEENS',-2020,-615,'#ffdfb0',26);
   text('LONG ISLAND CITY',-1990,-146,'#f2e9f8',18);
   text('HOBOKEN',2045,-444);
   text('JERSEY CITY',1935,1210);
   text('FORT GREENE',-770,2140);
   text('BED-STUY',-1830,2030);
   c.save();c.rotate(-PI/2);text('HUDSON  RIVER',-486,-1606,'#a5daf5',18);c.restore();
   c.fillStyle='#ffdfb0';c.beginPath();c.moveTo(450,-423);c.lineTo(462,-380);c.lineTo(450,-388);c.lineTo(438,-380);c.fill();
   c.font='900 26px Arial';c.fillText('N',450,-434);
   for(let i=0;i<cityPlaces.length;i++){
     let [dx,dy]=cityPlaces[i],x=-dx*scale,y=dy*scale,[u,v]=nyPoint(i,scale);
     let active=pin?.place===i;
     c.lineWidth=4;c.strokeStyle=active?'#fff8d6':'#ffcf70';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
     c.fillStyle='#ffe8ac';c.beginPath();c.arc(x,y,4,0,2*PI);c.fill();
     c.fillStyle=active?'#ff5077':'#ffcb63';
     c.lineWidth=4;c.strokeStyle=active?'#fff6ca':'#251c38';c.beginPath();c.arc(u,v,active?24:20,0,2*PI);c.fill();c.stroke();
     c.font=i>=9?'900 22px Arial':'900 26px Arial';c.fillStyle=active?'#fff':'#15152a';c.fillText(i+1,u,v+(i>=9?7:9));
     $('places').children[i].setAttribute('aria-pressed',String(active))
   }
   c.restore()
 }
 `);
 replace(1399,1399,`
 $('pinText').textContent=pin?(pin.place!=null?cityPlaces[pin.place][2]:zoneName(pin.x,pin.z))+'   /   '+Math.round(Math.hypot(pin.x-r.x,pin.z-r.z))+' m':'Choose a landmark or mark the map';
 `);
 replace(1415,1419,`
 function nyPoint(i,scale){
   const delta=[[64,-29],[-64,-16],[56,31],[-48,24],[35,2],[0,0],[47,-2],[0,0],[-34,-17],[15,43],[-39,5],[-12,-25],[0,0]][i];
   return [delta[0]-cityPlaces[i][0]*scale,delta[1]+cityPlaces[i][1]*scale]
 }
 function nyChoose(i){
   let [x,z]=cityPlaces[i];pin={x,z,place:i};paintChart(true)
 }
 for(const [i,[x,z,title,b]] of cityPlaces.entries()){
   const key=document.createElement('button');
   key.innerHTML='<b>'+(i+1)+'</b><span>'+title+'<small>'+b+'</small></span>';
   key.onclick=()=>nyChoose(i);$('places').appendChild(key)
 }
 $('atlasCity').onpointerdown=e=>{
   const el=e.currentTarget,b=el.getBoundingClientRect();
   let x=((e.clientX-b.left)/b.width-.5)*el.width,z=((e.clientY-b.top)/b.height-.5)*el.height;
   let d=25,choice=-1;
   for(let i=0;i<cityPlaces.length;i++){
     const [u,v]=nyPoint(i,el.width/cityBounds.span),t=Math.hypot(u-x,v-z);
     if(t<d){choice=i;d=t}
   }
   if(choice>=0){nyChoose(choice);return}
   pin={x:clamp(-x/el.width*cityBounds.span,-2440,2440),z:clamp(z/el.height*cityBounds.span,-2432,2432)};
   paintChart(true)
 };
 `);
 after(4132,`
 if(mapOpen&&/^Digit[1-9]$/.test(k)){e.preventDefault();nyChoose(+k.slice(-1)-1);return}
 if(mapOpen&&k==='Enter'&&pin){e.preventDefault();doDrop(pin.x,pin.z);return}`);
 replace(1432,1432,at(1432).replace('PI)%8+8','PI)%8+12'));
}

