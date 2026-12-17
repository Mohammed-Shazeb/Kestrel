// Streets, building footprints, greenways and water share the world grid.
const nyAtlas={zoom:1,x:0,z:0,drag:null,points:[]};
function chartSurface(){
 const l=document.createElement('canvas');l.width=l.height=2808;
 const g=l.getContext('2d');g.translate(1404,1404);g.scale(.5,-.5);
 const fill=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(x,z,w,h)};
 const sea='#0a334a';
 fill(-2808,-2808,5616,5616,sea);
 const land=[];
 for(let i=-36;i<36;i++)for(let j=-39;j<39;j++){
   const x=avenueX(i),w=avenueX(i+1)-x,z=j*72;
   if(waterAt(x+w*.5,z+36))continue;
   land.push([x,z,w,i,j]);
   fill(x-9,z-9,w+18,90,'#15516a');
 }
 for(const [x,z,w] of land)fill(x-2,z-2,w+4,76,'#638494');
 for(const [x,z,w,i,j] of land){
   const green=cityGreen(x+w*.5,z+36);
   fill(x,z,w,72,green?'#246254':'#202e40');
   if(gardenCell(x+w*.5,z+36))continue;
   fill(x-2,z,i%5===0?7:4,72,i%5===0?'#65788b':'#425669');
   fill(x,z-2,w,j%5===0?7:4,j%5===0?'#65788b':'#425669');
 }
 for(let cell of sectors)for(let o of cell.cells){
   if(o.type==='park')fill(o.x-30,o.z-30,60,60,'#337a64');
   if(o.type==='water'&&onPier(o.x,o.z,o.j))fill(o.x-34,o.z-8,68,16,'#86969b')
 }
 for(const b of plots){
   fill(b.x-b.w+2,b.z-b.d-2,b.w*2,b.d*2,'#122236');
   fill(b.x-b.w,b.z-b.d,b.w*2,b.d*2,b.h>135?'#8196aa':b.h>76?'#576e85':b.h>36?'#3e5167':'#314356')
 }
 for(const {x,z} of spans)fill(x-102,z-7,204,14,'#e7bf78');
 for(const x of [-212,0,212]){
   fill(x-6,576,12,576,'#e6bd79');
   for(const z of [720,936])fill(x-13,z-7,26,14,'#f8eed8')
 }
 fill(-5,-2808,10,5616,'#889bb1');
 fill(-212,-1224,424,792,'#266657');
 for(const x of [-166,0,166])fill(x-3,-1224,6,792,'#7fa481');
 for(const z of [-660,-1071])fill(-212,z-3,424,6,'#7fa481');
 function shape(x,z,w,d,fn,c){
   g.beginPath();
   for(let i=0;i<96;i++){const t=i*Math.PI/48,r=fn(t);g.lineTo(x+w*r*cos(t),z+d*r*sin(t))}
   g.closePath();g.fillStyle=c;g.fill();g.lineWidth=5;g.strokeStyle='#90aca1';g.stroke()
 }
 shape(0,-859,118,170,t=>1-.064*sin(170*sin(t)*.043)-.038*sin(118*cos(t)*.057),sea);
 for(const [x,z,w,d] of [[-620,2460,196,290],[353,-2540,123,193]]){
   shape(x,z,w*.78,d*.78,()=>1,'#236654');
   shape(x+.26*w,z+.18*d,w*.27,d*.31,t=>1+.07*sin(t*4),sea);
 }
 for(const [lo,hi] of [[-2304,0],[1440,2808]]){
   g.beginPath();
   for(let z=lo;z<=hi;z+=72)g.lineTo(avenueSpine(z),z);
   g.strokeStyle='#233046';g.lineWidth=22;g.stroke();
   g.strokeStyle='#efbf81';g.lineWidth=11;g.stroke()
 }
 shape(libertyX,libertyZ,99,72,islandEdge,'#44906e');
 fill(libertyX-15,libertyZ-15,30,30,'#eed9a3');
 return l
}
function focusAtlas(x,z,zoom){
 const d=cityBounds.chartSpan*.5;
 nyAtlas.zoom=clamp(zoom,1,6);
 const edge=d-d/nyAtlas.zoom;
 nyAtlas.x=clamp(x,-edge,edge);nyAtlas.z=clamp(z,-edge,edge);
 paintChart(true)
}
function atlasLabels(c,K,scale){
 c.save();c.translate(K,K);
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 const points=nyAtlas.points=[];
 const taken=[];
 const reserve=(x,y,w,h)=>taken.push([x,y,w,h]);
 const fits=(x,y,w,h)=>abs(x)+w<K-5&&abs(y)+h<K-5&&!taken.some(([u,v,a,b])=>abs(x-u)<a+w&&abs(y-v)<b+h);
 reserve(450,-415,29,53);reserve(-410,456,85,38);
 reserve((nyAtlas.x-route.x)*scale,(route.z-nyAtlas.z)*scale,19,19);
 if(pin)reserve((nyAtlas.x-pin.x)*scale,(pin.z-nyAtlas.z)*scale,12,12);
 const offsets=[[63,-31],[-64,-16],[58,34],[-62,27],[36,4],[0,0],[54,5],[0,0],[-37,-27],[18,40],[-42,-10],[13,-17],[0,0],[40,4],[0,0],[0,0]];
 for(let i=0;i<cityPlaces.length;i++){
   const [dx,dy]=cityPlaces[i],x=(nyAtlas.x-dx)*scale,y=(dy-nyAtlas.z)*scale;
   const key=$('places').children[i],active=pin?.place===i;
   if(key)key.setAttribute('aria-pressed',String(active));
   if(abs(x)>K||abs(y)>K)continue;
   let u=x,v=y;
   for(let j=-2;j<36;j++){
     const t=j*2.4,rad=32+floor(j/6)*14;
     u=x+(j===-2?offsets[i][0]:j===-1?0:cos(t)*rad);
     v=y+(j===-2?offsets[i][1]:j===-1?0:sin(t)*rad);
     if(fits(u,v,20,20))break
   }
   points.push({i,x,y,u,v,active});reserve(u,v,20,20)
 }
 for(const {x,y,u,v} of points){
   c.lineWidth=2.5;c.strokeStyle='#ffdb8e';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
   c.fillStyle='#fff2b7';c.beginPath();c.arc(x,y,3.6,0,2*PI);c.fill()
 }
 const labels=[
  ['MANHATTAN',0,-1390,27],['BROOKLYN',-156,1610,28],['QUEENS',-1980,-690,29],
  ['NEW YORK HARBOR',1250,1350,20],['JERSEY CITY',2030,1180,19],['HARLEM',298,-1840,21],
  ['UPPER WEST SIDE',790,-910,18],['UPPER EAST SIDE',-788,-930,18],
  ['CENTRAL PARK',0,-1160,18],['MIDTOWN',0,-393,21],['CHELSEA',835,230,19],
  ['HOBOKEN',2025,-243,20],['ASTORIA',-1860,-1720,20],['EAST VILLAGE',-687,350,17],
  ['WILLIAMSBURG',-1800,1120,20],['BED-STUY',-1690,2060,19],['DUMBO',-45,1212,19],
  ['GREENPOINT',-1890,486,18],['INWOOD',0,-2680,20],['THE BRONX',-1450,-2430,23],
  ['WASHINGTON HEIGHTS',0,-2150,19],['RED HOOK',170,2120,19],['LIBERTY ISLAND',1164,2050,18],
  ['LONG ISLAND CITY',-1980,100,17],['NAVY YARD',-980,1324,17],['FORT GREENE',-680,1910,18],
  ['LOWER MANHATTAN',104,577,18],['EAST RIVER',-836,874,17],['HUDSON RIVER',1740,-975,17],
  ['PROSPECT PARK',-620,2450,19],['BROOKLYN HEIGHTS',393,1380,16],
  ['MIDTOWN EAST',-766,-330,16],['HELL’S KITCHEN',751,-387,16],['PARK SLOPE',-166,2624,17]
 ];
 if(nyAtlas.zoom>2){
   for(const [z,x,title] of [[-2200,302,'Broadway'],[-1340,403,'Broadway'],[-615,267,'Broadway'],[-74,40,'Broadway'],[1750,-325,'Flatbush Ave'],[2400,-710,'Flatbush Ave'],[1850,1030,'Ferry landing'],[834,210,'West span'],[-648,-1606,'Queensboro Bridge']])
     labels.push([title,x,z,16])
 }
 if(nyAtlas.zoom>1.6)for(const [x,z,title] of cityPlaces)labels.unshift([title,x,z+60,18]);
 for(const [s,x,z,size] of labels){
   const u=(nyAtlas.x-x)*scale,v=(z-nyAtlas.z)*scale;
   const sea=/RIVER|HARBOR/.test(s);
   c.font=(sea?'italic 600 ':'bold ')+size+'px Arial';
   const width=c.measureText(s).width/2+6;
   if(!fits(u,v,width,size*.6))continue;
   reserve(u,v,width,size*.6);
   c.lineWidth=5;c.strokeStyle='#0a192bd9';c.strokeText(s,u,v);
   c.fillStyle=sea?'#8ed6fa':s.includes('PARK')?'#9ffad6':size>22?'#ffe5b4':'#e8eff9';c.fillText(s,u,v)
 }
 for(const {i,u,v,active} of points){
   c.fillStyle=active?'#ff5077':'#ffcf70';c.lineWidth=3;c.strokeStyle=active?'white':'#152237';
   c.beginPath();c.arc(u,v,active?21:18,0,PI*2);c.fill();c.stroke();
   c.font='900 21px Arial';c.fillStyle=active?'white':'#102139';c.fillText(i+1,u,v+1)
 }
 c.fillStyle='#fff';c.beginPath();c.moveTo(450,-438);c.lineTo(461,-399);c.lineTo(450,-406);c.lineTo(439,-399);c.fill();
 c.font='bold 21px Arial';c.fillText('N',450,-459);
 const metres=scale>.76?100:scale>.37?200:500;
 c.fillRect(-465,461,metres*scale,4);c.textAlign='left';c.font='bold 17px Arial';c.fillText(metres+' m',-465,445);
 c.restore()
}
