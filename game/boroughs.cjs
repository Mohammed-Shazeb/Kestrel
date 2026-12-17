// The core (16 by 20 blocks) and its original three suspension spans stay
// fixed. Outside it, use the same shoreline for geometry, traffic and chart.
module.exports=(replace,after,read,at)=>{
 replace(1038,1038,at(1038).replace('{x:1640,z:1656}','{x:2456,z:2808,span:5616,offshore:180,chartSpan:6080}'));
 after(1059,read('harbor.js'));
 after(1059,`
 function riverBank(z,side){
   const row=floor(z/72);
   if(side<0){
     if(row>=3)return 8+68*Math.max(10,21-Math.floor((row-2)*1.17));
     return 1504-68*Math.min(14,Math.max(0,Math.floor((-row-11)*.54)))
   }
   if(row>=0)return 8+68*Math.max(8,22-Math.floor(row*1.35));
   return 1504-68*Math.min(13,Math.max(0,Math.floor((-row-4)*.38)))
 }
 function beyondShore(x,z){return abs(x)>cityBounds.x||abs(z)>cityBounds.z}
 function waterAt(x,z){
   if(beyondShore(x,z))return true;
   const a=abs(x),bank=riverBank(z,Math.sign(x));
   // Match each quay to its 68 × 72 m cell. Keep a full shipping channel
   // across the original three bridges and the same abutments at road links.
   if(a<552&&z>=0&&z<1440)return z>=648&&z<1080;
   const j=floor(z/72),i=floor((a-8)/68);
   if(x>0&&j>=9){
     const brooklyn=[8,8,8,8,8,8,9,10,11,10,9,9,8,7,7,6,6,7,8,8,7,6,7,8,8,9,10,10,9,8];
     const jersey=[24,24,25,26,26,27,27,27,26,25,24,24,25,25,26,26,27,28,29,29,28,28,29,30,30,31,32,32,33,34];
     return i>=brooklyn[j-9]&&i<jersey[j-9]
   }
   if(x<0&&j>=9){
     if(j>=15)return false;
     return i>=8&&i<[11,14,16,17,16,11][j-9]
   }
   const width=x>0&&j>=0?Math.max(3,24-(bank-8)/68):x<0&&j>=3?Math.max(3,24-(bank-8)/68):3;
   return a>bank&&a<bank+68*width
 }
 // Curb-to-curb links across the narrows. The supports double as available
 // web anchors. Keep the pedestrian way and traffic lanes completely open.
 const links=[[-1,-648],[-1,72],[1,-1512]];
 function crossLink(x,z){
   return links.some(([side,road])=>abs(z-road)<=7&&abs(x-side*(riverBank(road,side)+102))<=102)
 }
 const spans=[];
 function buildLinks(){
   for(const [side,z] of links){
     const x=side*(riverBank(z,side)+102);
     spans.push({x,z,...prefab(()=>{
       box(x-102,-.68,z-7,x+102,.11,z+7,16,steel,10,[.21,.222,.235]);
       for(let u=-101;u<102;u+=7)box(x+u,.115,z-.066,x+u+3,.135,z+.066,16,amber);
       for(let s of [-1,1]){
         const edge=z+s*6.57;
         box(x-102,.11,edge-.14,x+102,.83,edge+.14,16,steel,16,white);
         streetProp(x,edge,102,.14,.83);
         for(let offset of [-58,58]){
           const tx=x+offset;
           box(tx-1.6,0,edge-1,tx+1.6,64,edge+1,16,[.302,.398,.47]);
           registerVolume(tx,edge,1.6,1,64,0,'column');
           box(tx-1.7,63.8,edge-1.1,tx+1.7,64.24,edge+1.1,46,amber);
           if(s>0){
             box(tx-1.6,50,z-6,tx+1.6,52,z+6,16,steel);
             registerVolume(tx,z,1.6,6,52,50,'lintel')
           }
         }
         const h=u=>abs(u)>58?60-(abs(u)-58)*1.33:12+48*(u/58)**2;
         for(let u=-102;u<102;u+=2){
           const a=h(u),b=h(u+2);
           beam([x+u,a,edge],[x+u+2,b,edge],.23,steel);
           registerVolume(x+u+1,edge,1,.24,Math.max(a,b)+.23,Math.min(a,b)-.23,'cable');
           if(u%6===0){
             cylinder(x+u,.83,edge,.065,a-.83,white,5);
             streetProp(x+u,edge,.065,.065,a,.83)
           }
         }
       }
     })})
   }
 }
 `);
 replace(1073,1073,' for(let i=-36;i<36;i++)for(let j=-39;j<39;j++){');
 replace(1076,1078,`
 const sx=floor((i+36)/4)*4-36,sz=floor((j+39)/3)*3-39;
 let id=cellId(sx,sz);
 if(!map.has(id))map.set(id,{x:(sx+2)*68,z:(sz+1.5)*72,cells:[]});
 let part=map.get(id),rand=n=>hashCity(i,j,n),river=waterAt(x,z),coast=false;
 `);
 // Distinct low-rise residential blocks beyond the Midtown core, a second
 // glass skyline at Long Island City and stepped waterfront towers.
 after(1086,`
 if(abs(x)>1504||abs(z)>1656){
   const cluster=Math.min(Math.hypot(x+1970,z+250),Math.hypot(x-1890,z-263),Math.hypot(x+300,z-1710));
   high=cluster<315;
   const glass=high||rand(12)<.12;
   height=high?83+rand(4)*101+(315-cluster)*.12:glass?59+rand(6)*55:18+Math.floor(rand(4)*10)*3.4;
   kind=glass?2+floor(rand(3)*2):floor(rand(2)*2)
 }
 `);
 replace(1079,1079,at(1079).replace("rand(56)<.04","(rand(56)<.032||cityGreen(x,z)||reservedAvenue(x,z))"));
 replace(1117,1117,`if(onPier(x,z,j))box(x-34,0,z-8,x+34,.46,z+8,16,steel,11,wood);`);
 after(1059,`
 function onPier(x,z,j){
   const bank=riverBank(z,Math.sign(x));
   return abs(x)===bank+34&&j%4===0&&(x>0?z<648:z<690)&&!crossLink(x,z)
 }
 `);
 // Make the far side of a river readable before reaching the water.
 after(1160,' if(a.y>38||waterAt(a.x,a.z))range+=[55,118,146][tier];');
 after(1169,' if(d>1200&&part.far){gl.deleteBuffer(part.far.b);part.far=null}');
 // A cheap third level of detail continues the actual streets all the
 // way to the skyline. One tiny mesh per distant sector, built on demand.
 after(1169,`
 if(d>range+169&&d<(tier?2010:1310)&&a.y>20&&x*dx+z*dz>0&&abs(x*dz-z*dx)<(x*dx+z*dz)*1.7+180){
   const distant=blockProxy(part);
   if(distant.n)draw(distant.b,distant.n,0)
 }
 `);
 after(1158,read('stream.js'));
 after(1169,`if(d>2360&&part.distant){gl.deleteBuffer(part.distant.b);part.distant=null}
 if(route&&d<range+375&&d>range+169&&x*route.dx+z*route.dz>d*18)offerDistrict(part,'far',d-130);`);
 replace(1172,1173,`
 const ahead=route?(x*route.dx+z*route.dz)/Math.max(1,d):0;
 if(a.pitch<.45&&d>310&&abs(x*dz-z*dx)>Math.max(0,x*dx+z*dz)*Math.max(1.4,w/h)+248)continue;
 if(ahead>26&&d<[310,451,560][tier])key='near';
 offerDistrict(part,key,d-Math.max(-60,ahead)*1.4);
 let model=part[key]||part.near||part.far||blockProxy(part);
 if(model.n)draw(model.b,model.n,0)
 `);
 after(1174,'pumpCity();if(Math.hypot(a.x-libertyX,a.z-libertyZ)<920)draw(harborMesh.b,harborMesh.n,0);');
 after(685,`
 if(k==72.){
   vec2 window=fract(vec2((wp.x+wp.z)/4.,wp.y/4.));
   float pane=step(.24,window.x)*step(.28,window.y);
   if(night)c=col*.13+pane*vec3(.3,.19,.09)*step(.79,fract(sin(dot(floor(wp.xy*.25),vec2(12.4,18.1)))*437.23));
   else c*=dusk?vec3(.95,.76,.96):vec3(1.-pane*.12);
   haze=clamp(.29+.00031*d,.53,.93);
 }`);
 replace(2215,2215,at(2215).replace('if(route)','if(route||state==="ready")'));
 // Fill the dead strip below the old skyline with receding roof layers.
 after(431,`
 if(q.y>.67){
   float dx=atan(plane.x,zz)+angle.x;
   float band=smoothstep(.668,.706,q.y);
   vec3 farTone=theme==1.?vec3(.636,.697,.767):vec3(.064,.106,.173);
   for(int i=0;i<4;i++){
     float layer=float(i);
     float cell=floor(dx*(81.-14.*layer)+layer*47.);
     float v=fract(sin(cell*74.22+layer*13.54)*17321.63);
     float top=.702+layer*.039-v*v*(.026+.014*layer);
     if(q.y>top)farTone*=.94+v*.056;
   }
   c=mix(c,farTone,band);
 }`);
 after(1174,' for(const span of spans)if(abs(a.x-span.x)<range+110&&abs(a.z-span.z)<range)draw(span.b,span.n,0);');
 after(1702,'buildLinks();buildHarbor();');
 replace(1722,1722,`
 sea(-3800,2808,3800,3800);sea(-3800,-3800,3800,-2808);
 sea(-3800,-2808,-2456,2808);sea(2456,-2808,3800,2808)
 `);
 replace(487,487,at(487).replace('3312.','5616.'));
 replace(1705,1705,at(1705).replace('3312','cityBounds.span'));
 replace(1716,1716,at(1716).replace('h-1.44','h-2.13'));
};
