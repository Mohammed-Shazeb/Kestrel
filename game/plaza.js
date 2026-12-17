// Signed endpoints keep type readable from either side of the street.
function showFace(x,z,X,Z,y,h,k){
 face([x,y,z],[X,y,Z],[X,y+h,Z],[x,y+h,z],k,white)
}
function curveScreen(x,z,r,y,h,k){
 const xy=t=>[x+r*sin(PI*t),z-r*cos(PI*t)];
 for(let i=0;i<20;i++){
   let n=verts.length;
   showFace(...xy(i/20-.5),...xy((i+1)/20-.5),y,h,k);
   for(;n<verts.length;n+=9)verts[n+3]=(i+verts[n+3])/20
 }
}
function theatreRow(s,l,i,x,X,a,b,g,H){
 const top=Math.min(H-6,86),mid=(a+b)/2;
 if(i>0&&top>29){
   const z=a-.71,w=(X-x)/2,high=Math.min(35,top);
   box(x+.45,7,z,X-.45,high,a+.06,16,coal);
   streetProp(x+w,a-.36,w-.44,.37,high,7);
   showFace(x+.7,z-.021,X-.7,z-.021,7.38,3.21,83);
   showFace(x+.7,z-.02,x+w-.14,z-.02,10.88,high-11,l&&i===2?53:73+(i+4*l+(s>0?1:4))%9);
   showFace(x+w+.14,z-.02,X-.7,z-.02,10.88,high-11,i===2?51:73+(i*3+3*l+(s>0?4:0))%9)
 }
 if(!l&&i===0&&s>0){
   box(x,6,b,X,45,b+.6,16,ink);
   streetProp((x+X)*.5,b+.31,(X-x)/2,.32,45,6);
   showFace(X-.2,b+.64,x+.2,b+.64,6.12,4.3,87);
   showFace(X-.2,b+.64,x+.2,b+.64,10.72,33.99,80)
 }
 if(!l){
   let height=i===0?19:Math.min(H-36,[17,23,33,19,12,28,12][(i+(s>0?2:0))%7])-9;
   const x0=g-s*.92;
   if(height>1.7){
     box(x0-.42,7.76,a+.42,x0+.42,8+height,b-.42,16,coal);
     let pieces=height>8?3:1;
     for(let j=0;j<pieces;j++)panel(x0-s*.46,mix(a,b,j/pieces)+.65,mix(a,b,(j+1)/pieces)-.65,
       8,height-.18,s,pieces===1?83:i===1?[74,76,52][j]:73+(i+2*j+(s>0?3:0))%9);
     streetProp(x0,mid,.46,(b-a)*.5-.42,8+height,7.76)
   }
   if(i===0){
     panel(g-s*.84,a+6,b-6,28,17,s,s>0?79:75);
     streetProp(g-s*.44,mid,.42,(b-a)*.5-6,45,28)
   }
 }
 if(l===1&&i===1&&s>0){
   const edge=g-.73,h=Math.min(57,H-1);
   box(g-.64,5,a,g+.1,h,b,16,coal);
   streetProp(g-.35,mid,.37,(b-a)*.5,h,5);
   for(let k=0;k<3;k++)panel(edge,mix(a,b,k/3)+.18,mix(a,b,(k+1)/3)-.18,10,Math.min(24,h-10),1,[79,80,52][k]);
   panel(edge,a,b,5.2,4.35,1,88);
   if(h>35)panel(edge,a,b,34.3,h-34.45,1,87)
 }
}
function timesBall(x,y,z,r){
 const point=(i,j)=>[x+r*sin(i*PI/9)*cos(j*PI/9),y+r*cos(i*PI/9),z+r*sin(i*PI/9)*sin(j*PI/9)];
 const tint=[aqua,[1.25,.45,.66],[1.12,.95,.5],white,[.35,.59,1.32]];
 for(let i=0;i<9;i++)for(let j=0;j<18;j++){
   const A=point(i,j),B=point(i,j+1),C=point(i+1,j+1),D=point(i+1,j);
   face(A,B,C,C,95,tint[(i*3+j)%5]);face(A,C,D,D,95,tint[(i+j*3)%5]);
   beam(A,C,.025,steel);beam(A,B,.024,white)
 }
}
function umbrella(x,z){
 cylinder(x,.16,z,.047,2.67,steel,7);cylinder(x,.16,z,.32,.17,ink,8);
 cylinder(x,.89,z,.83,.065,[.84,.11,.15],12);
 for(let j=0;j<10;j++){
   const edge=n=>[x+1.85*cos(n*PI/5),2.25,z+1.85*sin(n*PI/5)];
   const a=edge(j),b=edge(j+1),top=[x,2.84,z];
   face(a,b,top,top,94,j%2?[.88,.058,.102]:[.65,.02,.077]);beam(top,a,.019,steel)
 }
 streetProp(x,z,.78,.78,.96);streetProp(x,z,.09,.09,2.81);
 for(let s of [-1,1]){
   const w=x+s*1.16,col=[.79,.04,.08];
   box(w-.27,.54,z-.29,w+.27,.61,z+.29,16,col);
   box(w+.28*s-.04,.58,z-.29,w+.28*s+.04,1.02,z+.29,16,col);
   for(let a of [-.22,.22])for(let b of [-.19,.19])beam([w+a,.17,z+b],[w-a,.59,z+b],.025,steel)
 }
}
function plazaCrowd(t,off,draw){
 const n=tier?49:24;
 for(let i=0;i<n;i++){
   let row=i%6,fast=i%5===0,span=fast?14:21;
   const phase=(hashCity(i,43)+t*(fast?.047:.028))%1;
   let x=38+(2*abs(phase-.5)-.5)*span,z=97+row*3.85+hashCity(5,i,7)*1.9;
   draw(x,z+off,phase<.5?-1:1,1,21+i*7,.176,fast?1.55:1.09)
 }
 for(let j=0;j<12;j++){
   const step=(j*7)%22+1,x=38+(j%2?1:-1)*(3+hashCity(j,3,6)*3);
   draw(x,93.2-step*.46+off-.23,1,0,51+j,.16+.173*(step+1),0)
 }
}
