// Streets share the city's existing texture and geometry passes.
module.exports=(replace,after,read)=>{
 after(678,read('road.glsl'));
 after(1956,read('streets.js'));
 after(1974,read('curb.js'));
 // A single layer of paint on the road avoids coplanar strips shimmering in flight.
 replace(1550,1551,'');
 replace(1150,1154,'');
 replace(1963,1964,'');
 // Extend the pavement back to the building line on the inner grid.
 after(1546,`
 for(let s of [-1,1])for(let l=0;l<8;l++){
   const lo=l?streetX(l)+5.15:17.98,hi=streetX(l+1)-5.15;
   if(i===1&&l===0&&s>0)continue;
   box(s>0?lo:-hi,-.085,z+5.15,s>0?hi:-lo,.128,Z-5.15,16,stone,11,[.46,.462,.485]);
 }`);
 after(1004,`walkHead(pole,d);`);
 after(1639,`if(i!==8&&i!==15)for(let s of [-1,1])avenueProps(i,s,z);`);
};
