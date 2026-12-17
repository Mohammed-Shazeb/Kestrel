const elAtlas=$('atlasCity');
function nyChoose(i){
 const [x,z]=cityPlaces[i];pin={x,z,place:i};
 if(nyAtlas.zoom>1)focusAtlas(x,z,nyAtlas.zoom);else paintChart(true)
}
for(const [i,[x,z,title,b]] of cityPlaces.entries()){
 const key=document.createElement('button');
 key.innerHTML='<b>'+(i+1)+'</b><span>'+title+'<small>'+b+'</small></span>';
 key.onclick=()=>nyChoose(i);$('places').appendChild(key)
}
function localChartPoint(e){
 const b=elAtlas.getBoundingClientRect();
 return [((e.clientX-b.left)/b.width-.5)*elAtlas.width,((e.clientY-b.top)/b.height-.5)*elAtlas.height]
}
function scaleChart(by,u=0,v=0){
 const next=clamp(nyAtlas.zoom*by,1,6);
 const f=cityBounds.chartSpan/elAtlas.width*(1/nyAtlas.zoom-1/next);
 focusAtlas(nyAtlas.x-u*f,nyAtlas.z+v*f,next)
}
$('zoomInNY').onclick=()=>focusAtlas(pin?.x??route.x,pin?.z??route.z,nyAtlas.zoom*1.65);
$('zoomOutNY').onclick=()=>scaleChart(1/1.65);
$('fitNY').onclick=()=>focusAtlas(0,0,1);
elAtlas.onwheel=e=>{e.preventDefault();scaleChart(Math.exp(-e.deltaY*.0015),...localChartPoint(e))};
elAtlas.onpointerdown=e=>{
 if(e.button!==0)return;
 const [u,v]=localChartPoint(e);elAtlas.setPointerCapture(e.pointerId);
 nyAtlas.drag={u,v,x:nyAtlas.x,z:nyAtlas.z,moved:false,id:e.pointerId}
};
elAtlas.onpointermove=e=>{
 const a=nyAtlas.drag;if(a?.id!==e.pointerId)return;
 const [u,v]=localChartPoint(e),f=cityBounds.chartSpan/(elAtlas.width*nyAtlas.zoom);
 if(Math.hypot(u-a.u,v-a.v)>7)a.moved=true;
 if(a.moved)focusAtlas(a.x+(u-a.u)*f,a.z-(v-a.v)*f,nyAtlas.zoom)
};
elAtlas.onpointercancel=()=>nyAtlas.drag=null;
elAtlas.onpointerup=e=>{
 const a=nyAtlas.drag;if(a?.id!==e.pointerId)return;nyAtlas.drag=null;
 if(a.moved)return;
 const [u,v]=localChartPoint(e);
 const item=nyAtlas.points.find(o=>Math.hypot(o.u-u,o.v-v)<22);
 if(item){nyChoose(item.i);return}
 const f=cityBounds.chartSpan/(elAtlas.width*nyAtlas.zoom);
 pin={x:clamp(nyAtlas.x-u*f,-2616,2616),z:clamp(nyAtlas.z+v*f,-2968,2968)};
 paintChart(true)
};
