// All support volumes are permanent. Stream only visual meshes. Each
// fallback is a few boxes, so abrupt direction changes never hide roofs.
const cityWork={tasks:[],ready:[],building:0};
function offerDistrict(part,key,score){
 if(part[key]||part.pending)return;
 const q=cityWork.tasks;
 const entry=q[cityWork.building]??={};
 cityWork.building++;entry.part=part;entry.key=key;entry.score=score
}
function pumpCity(){
 const w=cityWork,ready=w.ready;
 let start=performance.now(),bytes=0;
 while(ready.length&&performance.now()-start<1.35&&bytes<1800000){
   const {mesh,key,part}=ready.shift();part.pending=false;
   part[key]={b:buffer(mesh),n:mesh.length/9};bytes+=mesh.byteLength
 }
 w.tasks.length=w.building;
 w.tasks.sort((a,b)=>a.score-b.score);
 start=performance.now();
 for(let i=0;i<w.tasks.length&&ready.length<4&&performance.now()-start<2.2;i++){
   const {part,key}=w.tasks[i],saved=verts;
   districtBake=true;verts=[];
   try{
     for(const c of part.cells)drawOuterCell(c,key==='near');
     ready.push({part,key,mesh:new Float32Array(verts)});part.pending=true
   }finally{verts=saved;districtBake=false}
 }
 w.building=0
}
function blockProxy(part){
 return part.distant??=prefab(()=>{
   for(const o of part.cells){
     if(o.type==='water')face([o.x-34,0,o.z-36],[o.x+34,0,o.z-36],[o.x+34,0,o.z+36],[o.x-34,0,o.z+36],12,white);
     else {
       face([o.x-34,-.07,o.z-36],[o.x+34,-.07,o.z-36],[o.x+34,-.07,o.z+36],[o.x-34,-.07,o.z+36],16,stone);
       const b=o.lot;
       if(!b)continue;
       const tone=.74+o.rand(20)*.35;
       box(b.x-b.w,-2,b.z-b.d,b.x+b.w,o.tier?.h??b.h,b.z+b.d,72,[tone*.41,tone*.49,tone*.61],72,[.67,.7,.75])
     }
   }
 })
}
