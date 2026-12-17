const nyViews=[];
function bakeLandmarks(){
 function place(x,z,r,fn){nyViews.push({x,z,r,...prefab(fn)})}
 queensLine(place);
 drawAvenues(place);
 // Limestone terrace, a bronze fountain and twin rows of park benches.
 place(0,-635,85,()=>{
   const z=-655,rock=[.65,.55,.433],verdigris=[.15,.31,.284];
   cylinder(0,.039,z,19,.031,rock,36);
   cylinder(0,.07,z,17.8,.013,[.83,.72,.57],36);
   cylinder(0,.084,z,7.92,.58,rock,36);
   cylinder(0,.67,z,7.43,.155,[.13,.38,.436],32);
   cylinder(0,.82,z,1.54,1.9,verdigris,14,.79);
   cylinder(0,2.72,z,.78,.9,verdigris,20,3.51);
   cylinder(0,3.59,z,3.61,.185,rock,24);
   cylinder(0,3.75,z,1.12,2,verdigris,14,.5);
   cylinder(0,5.75,z,.66,.61,verdigris,20,1.86);
   cylinder(0,6.36,z,.62,2.52,verdigris,12,.37);
   cylinder(0,8.84,z,.34,.57,verdigris,8,.22);
   for(let s of [-1,1])for(let j=0;j<8;j++){
     beam([s*.22,8.46,z],[s*(2.41-j*.125),9.61-j*.24,z-.54],.128,verdigris)
   }
   streetProp(0,z,6.86,6.86,.83);streetProp(0,z,1.32,1.32,9.4);
   for(let j=0;j<26;j++){
      const point=t=>[(3.61+t)*cos(j*PI/13),3.68-1.28*t*t,z+(3.61+t)*sin(j*PI/13)];
      for(let i=0;i<5;i++)beam(point(i*.3),point((i+1)*.3),.045,[.63,.85,.871])
   }
   for(let s of [-1,1])for(let j=0;j<8;j++){
      const x=s*7.2,u=-630+j*8;
      box(x-.46,.45,u-1.65,x+.46,.55,u+1.65,16,wood);
      box(x+s*.4-.05,.55,u-1.65,x+s*.4+.05,1.13,u+1.65,16,wood);
      for(let side of [-1,1])cylinder(x,0,u+side*1.33,.078,.5,steel,5);
      streetProp(x,u,.46,1.65,1.13);
      if(j%2===0){
         cylinder(x,0,u+3.7,.082,3.55,steel,7);cylinder(x,3.55,u+3.7,.4,.56,white,8,.22);
         streetProp(x,u+3.7,.11,.11,4.11)
      }
   }
 });
 // Ornamental cast-iron arch across the narrow end of the lake.
 place(0,-978,103,()=>{
   const h=x=>.13+4.97*(1-(x/95)**2);
   for(let j=-95;j<95;j+=2){
     const a=h(j),b=h(j+2);
     face([j,a,-981],[j+2,b,-981],[j+2,b,-975],[j,a,-975],11,[.99,.87,.72]);
     registerVolume(j+1,-978,1,3,(a+b)/2,(a+b)/2-.51,'deck');
     for(let s of [-1,1]){
       const z=-978+s*3,iron=[.72,.72,.59];
       face([j,a-.46,z],[j+2,b-.46,z],[j+2,b,z],[j,a,z],16,iron);
       beam([j,a+1.06,z],[j+2,b+1.06,z],.079,iron);
       beam([j,a,z],[j,a+1.09,z],.066,iron);
       for(let n=0;n<2;n++){
         const y=h(j+n);
         beam([j+n,y,z],[j+n+1,y+1,z],.035,iron);
         beam([j+n+1,y,z],[j+n,y+1,z],.035,iron)
       }
       if((j+95)%30===0){
         cylinder(j,a,z,.131,2.21,steel,7);cylinder(j,a+2.19,z,.34,.65,white,8,.24);
         streetProp(j,z,.16,.16,a+2.85,a)
       }
     }
   }
 });
 // Twin stone bridge pylons get stepped Gothic arch profiles, keystones,
 // vertical suspenders and the diagonal fan of stays.
 for(let z of [720,936])place(0,z,93,()=>{
   for(let s of [-1,1]){
     const pier=s*12,tone=[.66,.55,.436];
     for(let y=14;y<102;y+=2.8){
       box(pier-2.17,y,z-3.37,pier+2.17,y+2.67,z+3.37,16,tone,16,stone)
     }
     for(let u of [-1,1]){
       let Z=z+u*3.52;
       for(let i=0;i<8;i++){
         const a=(8-i)*1.27,b=(7-i)*1.27,top=x=>70-.66*x/1.27-.135*(x/1.27)**2;
         face([s*a,top(a),Z],[s*b,top(b),Z],[s*b,73,Z],[s*a,73,Z],16,tone);
         beam([s*a,top(a),Z],[s*b,top(b),Z],.27,stone)
       }
       for(let i=1;i<8;i++)beam([s*12,92,z],[s*12,13,z+u*i*10],.059,[.5,.38,.28])
     }
     box(pier-2.36,101.6,z-3.49,pier+2.36,102.25,z+3.49,16,tone,16,white)
   }
 });
}
