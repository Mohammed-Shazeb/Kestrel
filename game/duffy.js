function duffySquare(){
 box(12.6,-.06,81,65,.16,135,16,stone,93,[.59,.57,.55]);
 for(let s of [-1,1]){
   const x=38+s*17;
   for(let j=0;j<3;j++){
     const w=x+j*s*1.11,u=38+s*(6+j*.99);
     face([w,.173,81],[w+.26,.173,81],[u+.26,.173,135],[u,.173,135],16,[.23,.23,.27])
   }
   for(let j=0;j<13;j++){
     const z=83+j*4.15,t=38+s*23.5;
     cylinder(t,.16,z,.127,.93,steel,6);cylinder(t,.88,z,.129,.09,white,6)
   }
   for(let z of [85,97,111,124,133]){
     const u=x+s*2;
     box(u-1.49,.15,z-.92,u+1.49,.83,z+.92,16,[.24,.25,.26]);
     for(let j=-1;j<=1;j++)cylinder(u+j*.84,.83,z,.64,.67,[.17,.37,.125],8,.41);
     streetProp(u,z,1.48,.92,1.34)
   }
   for(let j=0;j<4;j++)umbrella(38+s*(14+.5*(j%2)),94+j*6.77);
   for(let z of [89,119]){
     let u=38+s*20.7;
     cylinder(u,.16,z,.125,10,steel,8);streetProp(u,z,.13,.13,10.23);
     for(let j=-1;j<=1;j++)box(u-.22,9.76,z+j*.57-.2,u+.22,10.24,z+j*.57+.2,16,coal,46,lamp);
     showFace(u-1.73,z-.15,u+1.73,z-.15,4.3,.84,86);
     showFace(u+1.73,z+.15,u-1.73,z+.15,4.3,.84,86)
   }
 }
 // Red glass bleachers with a collision surface for each tread.
 for(let j=0;j<24;j++){
   const w=6.8+j*.081,z=93.2-j*.46,h=.16+.173*(j+1);
   box(38-w,.16,z-.46,38+w,h,z,94,[.77,.018,.065],94,[1,.061,.091]);
   box(38-w,h-.041,z,38+w,h,z+.016,94,[1,.31,.24]);
   rooftop(38,z-.23,w,.23,h,.16);
   for(let s of [-1,1]){
     let u=38+s*w;
     if(j%2===0)beam([u,h,z],[u,h+1,z],.036,white);
     beam([u,h+1,z],[u+s*.081,h+1.173,z-.46],.044,white)
   }
 }
 showFace(44,82.13,32,82.13,.51,3.47,84);
 // One Times Square, electronic ticker and ball mast.
 box(31,0,121,45,52,134,3,[.55,.67,.87],11,steel);
 registerVolume(38,127.5,7,6.5,52);plots.push({x:38,z:127.5,w:7,d:6.5,h:52});
 for(let j=0;j<2;j++){
   let x=31+j*7;
   showFace(x+.06,120.95,x+6.94,120.95,.17,4.02,32+j)
 }
 for(const [y,hh,k] of [[4.2,2.7,85],[7,13,73],[20.22,2.46,82],[22.91,13,81],[36.16,13,78],[49.36,2.5,87]]){
   box(30.2,y,120.22,45.8,y+hh,134,16,coal);
   showFace(30.2,120.16,45.8,120.16,y+.025,hh-.05,k);
   for(let s of [-1,1])panel(38+s*7.84,120.2,134,y,hh,-s,k<82?73+(k-71+(s===1?1:3))%9:k);
   showFace(45.8,134.09,30.2,134.09,y,hh,k<82?73+(k-68)%9:k)
 }
 streetProp(38,127.14,7.83,7.01,51.9,4.2);
 box(29.8,51.96,120,46.2,52.4,134.8,16,steel,11,white);
 rooftop(38,127.4,8.2,7.4,52.4,52);
 box(31,52.4,122,45,55,133,2,steel,16,coal);
 rooftop(38,127.5,7,5.5,55,52.4);
 for(let s of [-1,1]){
   for(let j=-3;j<=3;j++)cylinder(38+j*2,52.3,127+s*6.2,.046,1.2,white,5);
   beam([31,53.5,127+s*6.2],[45,53.5,127+s*6.2],.061,white)
 }
 cylinder(38,55,124,.22,10.3,white,10);
 streetProp(38,124,.22,.22,65.3,55);
 timesBall(38,61.7,124,2.52);streetProp(38,124,2.32,2.32,64.06,59.3);
 for(let s of [-1,1]){
   const x=38+s*16.5,z=128,h=s<0?30:39;
   box(x-3.65,.15,z-2,x+3.65,h,z+5,2,[.5,.58,.72],16,coal);
   cylinder(x,.16,z-2,3.66,h,steel,18);
   registerVolume(x,z,3.67,5.65,h+.16);
   for(let y=3,j=0;y<h-4;y+=9,j++){
     curveScreen(x,z-2,3.76,y,8.72,s<0?[75,77,79][j]:[74,76,80,75][j]);
     for(let ss of [-1,1])panel(x+ss*3.71,z-2,z+5,y,8.72,-ss,51+(j+(ss>0?1:0))%4)
   }
   curveScreen(x,z-2,3.77,.42,2.5,s<0?88:87);
   cylinder(x,h+.16,z-2,3.68,.27,white,16)
 }
}
