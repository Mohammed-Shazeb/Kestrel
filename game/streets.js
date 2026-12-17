// Reuse the unused quarter of the existing 2048px city atlas. No network fonts.
function streetLettering(g){
 const black='#091320',paper='#fffaf0',red='#f73635',green='#066244';
 function tile(n,draw){
   g.save();g.translate(1024+n%4*256,floor(n/4)*128);g.beginPath();g.rect(0,0,256,128);g.clip();
   g.textAlign='center';g.textBaseline='middle';fill('#000');draw();g.restore()
 }
 function fill(c,x=0,y=0,w=256,h=128){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(t,x,y,px,col,w){g.fillStyle=col;g.font='900 '+px+'px Arial';g.fillText(t,x,y,w)}
 function line(c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...p[0]);for(let pt of p.slice(1))g.lineTo(...pt);g.stroke()}
 function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 tile(0,()=>{label('ONLY',128,24,40,paper,219);label('TAXI',128,63,39,paper,208);label('BUS',128,104,42,paper,212)});
 for(const n of [1,2])tile(n,()=>{
   fill(paper,116,31,24,84);line(paper,13,[71,45],[128,12],[185,45]);
   if(n===2){line(paper,10,[128,78],[97,62],[34,62]);line(paper,10,[67,48],[28,62],[67,76])}
 });
 tile(3,()=>{
  g.scale(1,.51);line(paper,11,[67,65],[128,27],[189,65]);
  for(const x of [71,185]){disc(x,178,42,paper);disc(x,178,34,black)}
  line(paper,9,[71,177],[110,123],[160,123],[123,177],[71,177],[110,123],[94,103],[120,103]);
  line(paper,9,[123,177],[105,120]);line(paper,9,[185,177],[153,92],[181,92]);
 });
 tile(4,()=>{
   g.lineCap='round';disc(133,23,13,paper);line(paper,19,[129,44],[118,71]);line(paper,11,[94,62],[113,41],[136,48],[146,61],[166,62]);
   line(paper,13,[97,109],[121,70],[142,86],[154,111])
 });
 tile(5,()=>{
   g.lineCap='round';for(let i=0;i<4;i++)line('#ff5416',12,[102+i*17,[35,21,17,25][i]],[102+i*17,82]);
   fill('#ff5416',96,53,63,42);disc(128,83,30,'#ff5416');line('#ff5416',15,[148,88],[179,56])
 });
 tile(6,()=>{fill(paper);fill(black,4,6,248,116);fill(paper,12,40,184,49);
   g.fillStyle=paper;g.beginPath();g.moveTo(185,15);g.lineTo(246,64);g.lineTo(185,113);g.fill();
   label('ONE WAY',102,65,41,black,168)});
 tile(7,()=>{fill(paper);fill('#b10d24',4,6,248,56);label('NO STANDING',128,35,31,paper,232);label('7AM – 7PM',128,92,36,'#9b1431',221)});
 for(const n of [8,9,10])tile(n,()=>{
   fill('#0b1119');fill(paper,7,7,242,4);
   label('Subway',86,65,45,paper,141);
   g.scale(1,2);
   const routes=n===8?'127':n===9?'ACE':'NRW';
   for(let j=0;j<3;j++){
     const x=172+32*j;
     disc(x,32,15,n===8?j===2?'#ae3acb':red:n===9?'#2167de':'#fec21a');
     label(routes[j],x,33,21,n===10?black:paper,27)
   }
 });
 tile(11,()=>{fill('#003764');label('M  42',127,41,63,paper,211);fill('#188adc',0,78,256,50);label('CROSSTOWN',128,102,30,paper,223)});
 tile(12,()=>{fill('#ffd251');label('HOT DOGS',128,46,57,'#bf1411',240);fill('#bc1c19',1,80,254,48);label('PRETZELS   ·   SODA',128,103,26,paper,240)});
 tile(13,()=>{fill('#183e73');label('DAILY',128,38,61,paper,245);label('NEWS',128,92,61,paper,245)});
 tile(14,()=>{fill('#c41924');label('POST',128,64,99,paper,234)});
 tile(15,()=>{fill('#154227');label('PARK',128,65,91,paper,234)});
 for(let [i,name] of ['6 Av','7 Av','8 Av','Madison Av','W 42 St','W 34 St','Canal St','W 49 St','Broadway','Lexington Av','5 Av','Fulton St','Atlantic Av','Queens Blvd','Church St','Houston St'].entries()){
   tile(16+i,()=>{fill(green);g.strokeStyle=paper;g.lineWidth=4;g.strokeRect(6,7,244,114);g.scale(1,1.86);label(name,128,36,43,paper,224)})
 }
}
function curbSign(x,z,dx,dz,y,h,id,lit=0){
 face([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],99,[id,lit,0])
}
function walkHead(x,z){
 const ochre=[.965,.47,.031];
 box(x-.39,2.38,z-.227,x+.39,3.24,z+.227,16,ochre);
 for(const s of [-1,1]){
   curbSign(x,z-s*.234,s*.353,0,2.44,.74,5,1);
   curbSign(x+s*.398,z,0,s*.223,2.46,.69,4,1)
 }
 streetProp(x,z,.405,.24,3.25,2.36)
}
function sideWalkLight(x,z,s){
 box(x-.115,2.78,z-.32,x+.115,3.48,z+.32,16,[.93,.52,.086]);
 for(const t of [-1,1])curbSign(x+t*.12,z,0,t*.295,2.82,.616,4,1)
}
function hydrant(x,z,h){
 const grey=[.78,.77,.715],dark=[.073,.092,.113];
 cylinder(x,h,z,.218,.11,dark,9);
 cylinder(x,h+.09,z,.159,.58,dark,9);
 cylinder(x,h+.627,z,.213,.092,grey,10);
 cylinder(x,h+.716,z,.187,.146,grey,10,.105);
 cylinder(x,h+.86,z,.067,.071,dark,6);
 box(x-.25,h+.345,z-.092,x+.25,h+.522,z+.092,16,grey);
 box(x-.092,h+.351,z-.226,x+.092,h+.522,z+.224,16,dark)
}
function avenueProps(i,s,z){
 if(i===1&&s>0)return;
 const x=13.38*s,h=.162;
 hydrant(x,z+9,h);streetProp(x,z+9,.25,.23,1.1);
 // The middle strip is kept clear for pedestrians. Place stalls and stairs
 // between existing tree pits, beyond the crossing and the lamp columns.
 const t=z+34.4;
 if((s<0&&[1,4,7,16,18].includes(i))||(s>0&&[2,5,17].includes(i))){
    const dark=[.034,.122,.095],rail=[.088,.291,.206];
    const cx=13.65*s;
    box(cx-.835,h,t-2.58,cx+.835,.24,t+2.58,16,ink);
    for(let j=0;j<6;j++)box(cx-.72,.24,t-2.55+j*.42,cx+.72,.278,t-2.54+j*.42,16,trim);
    for(let v of [-1,1]){
      const bx=cx+v*.797;
      for(let j=0;j<19;j++)box(bx-.026,.21,t-2.49+j*.275,bx+.026,1.18,t-2.44+j*.275,16,rail);
      box(bx-.063,1.17,t-2.56,bx+.063,1.282,t+2.56,16,dark);
      for(let k of [-1,1]){
        const a=t+k*2.5;
        cylinder(bx,h,a,.104,2.53,dark,8);
        cylinder(bx,2.67,a,.126,.192,white,9,.235);
        cylinder(bx,2.87,a,.235,.205,[.041,1.36,.53],10,.088);
        streetProp(bx,a,.13,.13,3.084)
      }
    }
    for(let k of [-1,1]){
      const a=t+k*2.5;
      box(cx-.82,1.96,a-.068,cx+.82,2.55,a+.068,16,dark);
      curbSign(cx,a+k*.075,-k*.788,0,1.979,.551,8+(i-1)%3,1);
      streetProp(cx,a,.82,.075,2.55,1.96);
    }
    streetProp(cx,t,.86,2.59,1.28);
 }else if((i+(s>0?1:0))%3!==0){
    // Stainless-steel food cart with a scalloped two-colour umbrella.
    const gold=[1.23,.705,.026],blue=[.038,.291,.71];
    const metal=[.61,.659,.704];
    box(x-.48,.3,t-1.04,x+.48,1.12,t+1.04,16,metal);
    box(x-.524,1.12,t-1.12,x+.524,1.225,t+1.12,16,steel);
    for(let j of [-1,1]){
      curbSign(x+j*.487,t,0,j*.943,.46,.56,12,1);
      curbSign(x,t+j*1.048,-j*.454,0,.48,.5,12,1);
      for(let v of [-1,1])cylinder(x+j*.39,.165,t+v*.83,.097,.225,coal,7)
    }
    cylinder(x,1.22,t,.038,1.51,steel,8);
    for(let j=-1;j<=1;j++)cylinder(x+.16,1.225,t+.51+j*.184,.054,.23,j>0?gold:[.9,.08,.033],6,.039);
    const point=(j,r,y)=>[x+sin(j*PI/6)*r,y,t+cos(j*PI/6)*r];
    for(let j=0;j<12;j++){
      const a=point(j,1.18,2.31),b=point(j+1,1.18,2.31),c=j%2?gold:blue;
      const peak=[x,2.768,t];
      face(a,b,peak,peak,16,c);face(point(j,1.18,2.12),point(j+1,1.18,2.12),b,a,16,c)
    }
    streetProp(x,t,.53,1.12,1.24);streetProp(x,t,.05,.05,2.75,1.2);
    streetProp(x,t,1.12,1.12,2.72,2.12);
 }
 const stop=z+57.1;
 cylinder(x,h,stop,.055,3.45,steel,6);
 for(let dir of [-1,1])curbSign(x,stop-dir*.066,dir*.393,0,2.76,.773,(i+s)%3?7:11);
 streetProp(x,stop,.082,.082,3.62);
 streetProp(x,stop,.398,.067,3.53,2.76)
}
