// New York Harbor. The same radial outline drives the island, chart and feet.
const libertyX=1164,libertyZ=1820;
let harborMesh;
function cityGreen(x,z){
 return Math.hypot((x+620)/212,(z-2460)/308)<1||
   Math.hypot((x-353)/134,(z+2540)/214)<1||
   (z>1440&&z<2160&&x>0&&!waterAt(x,z)&&waterAt(x+68,z))||
   (z<525&&z> -1860&&x>0&&x===riverBank(z,1)-34&&floor(z/216)%3!==0)
}
function islandEdge(t){return 1+.087*cos(3*t+.9)+.046*sin(5*t)}
function onLiberty(x,z){
 const a=(x-libertyX)/99,b=(z-libertyZ)/72;
 return abs(a)<1.15&&abs(b)<1.15&&a*a+b*b<islandEdge(Math.atan2(b,a))**2
}
function buildHarbor(){
 const X=libertyX,Z=libertyZ;
 const green=[.28,.635,.523],pale=[.54,.816,.68],dark=[.123,.332,.318],sand=[.76,.683,.559],granite=[.51,.477,.46];
 const paint=(c,v)=>c.map(n=>n*v);
 const ring=(i,r,h)=>{let t=i*PI/48,f=islandEdge(t)*r;return [X+99*cos(t)*f,h,Z+72*sin(t)*f]};
 harborMesh=prefab(()=>{
   for(let i=0;i<96;i++){
     for(const [a,b,h,k,c] of [[1,1,-.4,.62,granite],[1,.96,.62,.62,sand],[.96,.89,.62,.62,[.19,.38,.22]],[.89,.83,.62,.62,sand],[.83,0,.62,.62,[.21,.41,.255]]])
       face(ring(i,a,h),ring(i+1,a,h),ring(i+1,b,k),ring(i,b,k),16,c);
     if(i%3===0&&i%48>4&&i%48<44){
       const [x,y,z]=ring(i,.74+.035*cos(i),.62);
       cylinder(x,y,z,.32,5,wood,6);
       cylinder(x,y+2,z,2.3,3.5,[.12,.3,.18],9,4.1);
       cylinder(x,y+5.5,z,4.1,3.4,[.22,.45,.21],9,.55);
       streetProp(x,z,.35,.35,5,.62)
     }
   }
   // A ferry landing and broad pedestrian promenade on the east side.
   box(X-129,-.34,Z-4,X-78,.65,Z+4,16,granite,16,sand);
   box(X-130,-.34,Z-18,X-121,.68,Z+18,16,granite,16,sand);
   rooftop(X-103.5,Z,25.5,4,.65,-.34);rooftop(X-125.5,Z,4.5,18,.68,-.34);
   for(let s of [-1,1]){
     box(X+s*50-17,.62,Z-3.85,X+s*50+17,.653,Z+3.85,16,sand);
     for(let j=0;j<6;j++){
       let x=X+s*(38+j*6.5);
       for(let a of [-1,1]){
         cylinder(x,.62,Z+6*a,.107,3.43,ink,6);cylinder(x,4.05,Z+a*6,.37,.54,[1.75,1.31,.61],8,.28);
         streetProp(x,Z+a*6,.14,.14,4.6,.62)
       }
     }
     for(let j=0;j<6;j++)cylinder(X-122-j*1.4,0,Z+s*17.7,.34,1.59,wood,7)
   }
   // Eleven bastions of Fort Wood.
   function star(i,h){let a=PI*i/11,r=i%2?24:34;return [X+r*cos(a),h,Z+r*sin(a)]}
   for(let i=0;i<22;i++){
     face(star(i,.62),star(i+1,.62),star(i+1,5),star(i,5),16,paint(granite,.84+.18*cos(i)));
     face(star(i,5),star(i+1,5),[X,5,Z],[X,5,Z],16,sand);
     beam(star(i,5.12),star(i+1,5.12),.16,stone);
   }
   // Narrow collision slices follow the fort rather than filling its corners.
   for(let i=-33;i<=33;i+=2){
     const cuts=[];
     for(let j=0;j<22;j++){
       const [a,,u]=star(j,5),[b,,v]=star(j+1,5);
       if((a<X+i)!==(b<X+i))cuts.push(u+(v-u)*(X+i-a)/(b-a))
     }
     cuts.sort((a,b)=>a-b);
     for(let j=0;j<cuts.length;j+=2)rooftop(X+i,(cuts[j]+cuts[j+1])/2,1,(cuts[j+1]-cuts[j])/2,5,.62);
   }
   for(const [y,h,r,c] of [[5,8,17,granite],[8,10,16,sand],[10,13,14,granite],[13,15,14.6,sand],[15,31,12,sand],[31,33,13,granite],[33,35,13.5,sand],[35,43,10,granite],[43,45,11.5,sand],[45,47,10,sand]]){
     box(X-r,y,Z-r,X+r,h,Z+r,16,c);rooftop(X,Z,r,r,h,y);
   }
   for(let s of [-1,1])for(let i=-3;i<=3;i++){
     const u=2.72*i;
     box(X+u-.54,35,Z+s*10-.15,X+u+.54,42,Z+s*10+.15,16,sand);
     box(X+s*10-.15,35,Z+u-.54,X+s*10+.15,42,Z+u+.54,16,sand);
     box(X+u-.72,17,Z+s*12-.02,X+u+.72,28,Z+s*12+.02,16,granite);
     box(X+s*12-.02,17,Z+u-.72,X+s*12+.02,28,Z+u+.72,16,granite)
   }
   // Draped copper, with the folds shifting at the waist and shoulder.
   const sections=[[47,7,5,0],[51,6.8,4.8,.3],[59,5.7,4,.7],[65,4.7,3.6,.5],[69,5.7,3.6,0],[73,6,3.1,-.48],[74,2.1,2.1,-.5]];
   function pleat([y,w,d,o],j){
     let t=2*PI*j/44+.013*(y-47),f=j%2?.91:1.05;
     return [X+o+w*f*cos(t),y+(y>64?.96*cos(t):0),Z+d*f*sin(t)]
   }
   for(let i=1;i<sections.length;i++){
     let a=sections[i-1],b=sections[i];
     for(let j=0;j<44;j++)face(pleat(a,j),pleat(a,j+1),pleat(b,j+1),pleat(b,j),16,paint(green,(j%2?.76:1.09)+.13*cos(j)));
     registerVolume(X+a[3],Z,a[1],a[2],b[0],a[0],'column')
   }
   const tube=(a,b,r,R,c)=>{
     function pt([x,y,z],i,w){let t=PI*i/7;return [X+x+w*cos(t),y,Z+z+w*sin(t)]}
     for(let j=0;j<14;j++)face(pt(a,j,r),pt(a,j+1,r),pt(b,j+1,R),pt(b,j,R),16,paint(c,.9+.17*cos(PI*j/7)));
     registerVolume(X+(a[0]+b[0])/2,Z+(a[2]+b[2])/2,r+abs(b[0]-a[0])/2,r+abs(b[2]-a[2])/2,b[1],a[1],'column')
   };
   tube([-4,70,0],[-7.4,76,0],2.7,2.1,green);
   tube([-7.4,76,0],[-8,85,-1],1.45,1.12,pale);
   tube([5,64,0],[6.1,70,-2],2.1,1.72,green);
   box(X+2,65,Z-5,X+7.5,73,Z-3.8,16,dark,16,pale);
   for(let j=0;j<10;j++){
     const u=j/10;
     beam([X-5+u,73+u,Z-2.69],[X+4.85,65+u,Z-3.84],.19,j%2?pale:green);
   }
   cylinder(X,73,Z,1.6,2.8,green);
   cylinder(X,75,Z,1.44,4.5,pale,14,2.46);
   cylinder(X,76,Z+.82,2.26,4,dark,13,2.04);
   box(X-.24,76.6,Z-2.26,X+.24,78.15,Z-1.64,16,green);
   for(let s of [-1,1])box(X+s*.79-.41,77.72,Z-2.07,X+s*.79+.41,77.95,Z-1.82,16,dark);
   cylinder(X,79,Z,2.82,1.24,green,18,2.3);
   cylinder(X,80.24,Z,2.3,1.25,green,16,.3);
   for(let j=0;j<7;j++){
     const a=(j-3)*.51,t=[X+6.1*sin(a),84-1.1*abs(j-3),Z-4.6*cos(a)];
     face([X+2.65*sin(a-.22),79,Z-2.65*cos(a-.22)],[X+2.65*sin(a+.22),79,Z-2.65*cos(a+.22)],t,t,16,pale)
   }
   registerVolume(X,Z,2.74,2.72,81.5,74,'column');
   cylinder(X-8,84,Z-1,.56,4,green);
   cylinder(X-8,87,Z-1,1.1,1.5,green,14,2.1);
   cylinder(X-8,88.5,Z-1,2.14,.55,dark);
   for(let j=-1;j<=1;j++){
     const x=X-8+j*.69;
     cylinder(x,89.06,Z-1,.83,j?2.35:4,[1.65,1.21,.23],9,.05);
     box(x-.36,89,Z-1.4,x+.36,90.32,Z-.6,46,amber)
   }
   rooftop(X-8,Z-1,2.1,2.1,93,84);
 })
}

// Diagonal avenues are cut through the parcel grid before roofs are registered.
// One centreline is used for lane paint, block reservations and map projection.
function avenueSpine(z){
 if(z>=-2304&&z<=0){
   if(z>=-432)return -z*212/432;
   if(z>=-1152)return 212+(-z-432)*.30;
   return 428+(z+1152)*.135;
 }
 if(z>=1440&&z<=2808)return -144-(z-1440)*.596;
 return -10000
}
function reservedAvenue(x,z){return abs(x-avenueSpine(z))<50}
function gardenCell(x,z){
 return Math.hypot((x+620)/212,(z-2460)/308)<1||Math.hypot((x-353)/134,(z+2540)/214)<1
}
function drawAvenues(place){
 for(let [lo,hi] of [[-2304,0],[1440,2808]])for(let z=lo;z<hi;z+=72){
   const x=avenueSpine(z),end=avenueSpine(z+72);
   place(x,z+36,80,()=>{
     function lane(u,v,d,e,y,col,k=16){
       const a=x+(end-x)*d/72,b=x+(end-x)*e/72;
       face([a+u,y,z+d],[a+v,y,z+d],[b+v,y,z+e],[b+u,y,z+e],k,col)
     }
     lane(-12,12,0,72,.084,[.525,.514,.494]);
     lane(-8.7,8.7,0,72,.098,[.134,.148,.17]);
     for(let s of [-1,1]){
       lane(s*.06,s*.21,0,72,.12,[1.08,.72,.18]);
       lane(s*8,s*8.15,0,72,.12,white);
       for(let j=8;j<65;j+=8)lane(s*4,s*4.13,j,j+3.5,.12,white);
       for(let j=0;j<8;j++)lane(s*(j+.2),s*(j+.76),4,7.2,.123,white);
       const X=x+(end-x)*.5+s*10.1;
       cylinder(X,.09,z+36,.094,6.35,ink,6);
       beam([X,6.39,z+36],[X-s*2,6.39,z+36],.075,steel);
       box(X-s*2-.46,6.18,z+35.83,X-s*2+.46,6.33,z+36.17,46,lamp);
       streetProp(X,z+36,.13,.13,6.46,.09)
     }
   })
 }
}
