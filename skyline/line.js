const delta=sub(target,cableStart),dist=len(delta);
 if(dist<.04)continue;
 const direction=unit(delta),basis=abs(direction[2])>.93?X:Z;
 const across=unit(cross(direction,basis));
 // Stable flight time, measured from the start of this particular cast.
 const shot=zip||rope;
 const transit=shot.transit??=clamp(.036+dist*.00081,.053,.114);
 const travel=prefs.reducedFX?1:clamp((age-.013)/transit);
 if(travel<=0)continue;
 const reach=travel*(1.22-.22*travel);
 const tip=lerp(cableStart,target,reach),slack=1-load;
 const settle=age-transit-.013;
 const pulse=clearance>.999&&!prefs.reducedFX?Math.exp(-Math.max(0,settle)*19):0;
 const tint=runner?[.68,.875,1.01]:[.86,.87,.91];
 const count=tier===0?9:17;
 let last=cableStart;
 for(let i=1;i<=count;i++){
   const u=i/count,arch=sin(PI*u);
   let b=lerp(cableStart,tip,u);
   const bend=pulse*arch*reach*(.052+.041*slack)*sin(7*u-26*age);
   b=add(b,across,bend);
   b[1]-=arch*reach*(.028*slack+.066*pulse);
   const r=.0046+Math.min(.026,len(b)*.00041)+.00085*load;
   loft(last,b,basis,[[0,r],[1,r]],tint,6);
   last=b
 }
 if(travel<1&&travel>.13){
   const radius=.011+Math.min(.042,dist*reach*.00061);
   ball(tip,[X,Y,Z],radius,radius,radius,tint)
 }
 }
