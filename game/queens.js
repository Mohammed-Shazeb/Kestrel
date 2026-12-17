// A stationary train at a raised Queens platform. Build in short sections
// so streets outside the area never submit the rails and sleepers.
function queensLine(place){
 const center=-1912,oxide=[.16,.235,.209],silver=[.69,.739,.76],rubber=[.09,.11,.137];
 const left=center-5.42,right=center+5.42;
 const station=-1224;
 for(let i=-23;i<=-11;i++){
   let z=i*72;
   place(center,z+36,48,()=>{
     box(left,10.08,z,right,11,z+72,16,oxide,16,[.23,.219,.191]);
     registerVolume(center,z+36,5.42,36,11,10.08,'deck');
     for(let j=0;j<2;j++){
       const u=z+18+j*36;
       for(let s of [-1,1]){
         const x=center+s*5.72;
         box(x-.33,.04,u-.53,x+.33,10.47,u+.53,16,oxide);
         streetProp(x,u,.33,.53,10.47);
         for(let d of [-1,1])beam([x,6.5,u],[x,10.1,u+d*5],.26,oxide)
       }
       box(center-6.28,9.3,u-.48,center+6.28,10.38,u+.48,16,oxide);
       streetProp(center,u,6.28,.48,10.38,9.3)
     }
     for(let s of [-1,1]){
       let x=center+s*5.28;
       box(x-.15,9.5,z,x+.15,11.36,z+72,16,oxide);
       streetProp(x,z+36,.15,36,11.36,9.5);
       for(let k=0;k<2;k++){
         let rail=center+s*(1.66+k*1.46);
         box(rail-.062,11,z,rail+.062,11.17,z+72,16,steel,16,silver)
       }
     }
     for(let f=0;f<72;f+=2.25)box(center-4.29,11.01,z+f,center+4.29,11.09,z+f+.24,16,wood);
   })
 }
 place(center,station,115,()=>{
   let x=center+2.39;
   for(let j=-3;j<=3;j++){
     let z=station+18.65*j;
     box(x-1.39,11.76,z-9.12,x+1.39,15.02,z+9.12,16,silver,16,[.85,.85,.81]);
     box(x-1.23,11.12,z-9.07,x+1.23,11.83,z+9.07,16,rubber);
     box(x-1.26,15,z-8.68,x+1.26,15.25,z+8.68,16,stone,16,silver);
     registerVolume(x,z,1.45,9.14,15.25,11.11,'roof');
     for(let s of [-1,1]){
       let u=x+s*1.407;
       panel(u,z-9.08,z+9.09,12.93,1.46,-s,16,rubber);
       panel(u,z-9.08,z+9.09,14.47,.14,-s,16,[.064,.178,.55]);
       panel(u,z-9.08,z+9.09,14.64,.08,-s,16,amber);
       for(let k=0;k<12;k++){
         const v=z-8.31+1.51*k;
         if(k%4===1){
           panel(u+s*.014,v-.71,v+.71,11.82,2.86,-s,16,[.45,.49,.52]);
           panel(u+s*.024,v-.023,v+.023,11.82,2.86,-s,16,ink);
           for(let sign of [-1,1])panel(u+s*.03,v+sign*.28-.21,v+sign*.28+.21,13.14,1.01,-s,16,[.13,.21,.24])
         }else panel(u+s*.025,v-.62,v+.62,13.04,1.11,-s,16,[.27,.42,.482])
       }
       const end=z+s*9.15;
       face([x-1.32,12.76,end+.01*s],[x+1.32,12.76,end+.01*s],[x+1.32,14.69,end+.01*s],[x-1.32,14.69,end+.01*s],16,rubber);
       for(let t of [-1,1]){
         let a=x+t*.89;
         face([a-.29,12.94,end+.02*s],[a+.29,12.94,end+.02*s],[a+.29,14.34,end+.02*s],[a-.29,14.34,end+.02*s],16,[.23,.345,.451]);
         box(a-.15,12.21,end-.04,a+.15,12.55,end+.04,46,s<0?lamp:rose)
       }
       showFace(x+.44*s,end+.03*s,x-.44*s,end+.03*s,13.6,.88,98)
     }
   }
   box(center+4.15,10.24,station-70,center+8.51,12.15,station+70,16,oxide,11,stone);
   registerVolume(center+6.33,station,2.18,70,12.15,10.24,'deck');
   box(center+4.15,12.15,station-70,center+4.49,12.18,station+70,16,amber);
   for(let j=-3;j<=3;j++){
     const u=station+18*j;
     cylinder(center+7,12.15,u,.112,4.3,oxide,6);streetProp(center+7,u,.112,.112,16.45,12.15);
     panel(center+6.84,u-2.24,u+2.24,14.59,1.11,1,62);
     panel(center+6.81,u-2.2,u-.44,14.59,1.11,1,16,rubber);
     panel(center+6.79,u-1.63,u-.66,14.66,.97,1,98)
   }
   box(center+3.83,16.4,station-58,center+8.7,16.78,station+58,16,oxide,16,silver);
   rooftop(center+6.265,station,2.435,58,16.78,16.4)
 })
}
