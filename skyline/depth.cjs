// Use the same depth mapping in every draw writing the shared scene buffer.
// Keep the original 720 m far plane for culling and distant haze.
module.exports=(swap)=>{
 swap('function shader(type,code){',`const skylineClip=gl.getExtension('EXT_clip_control');
 function skylineDepth(expr,outline=false){
   // With ZERO_TO_ONE and floating depth, the small far-field value stays
   // representable without subtracting two nearly equal numbers in NDC.
   // Otherwise the fixed-point path trades 4.5 cm at the near plane for
   // 50% more usable depth levels at distant facades.
   const base=skylineClip?'.09-'+expr+'*.000125':expr+'*1.000375-.27';
   if(!outline)return base;
   // A negative edge is a planar foot shadow. Its vertices already sit
   // above the deck; applying the silhouette offset would bring it through feet.
   return base+(skylineClip?'-max(edge,0.)*.0625':'+max(edge,0.)*.1875');
 }
 function skylineDepthState(){
   if(skylineClip)skylineClip.clipControlEXT(skylineClip.LOWER_LEFT_EXT,skylineClip.ZERO_TO_ONE_EXT);
   gl.clearDepth(skylineClip?0:1);
   gl.depthFunc(skylineClip?gl.GREATER:gl.LESS);
 }
function shader(type,code){`);
 swap('gl.DEPTH_COMPONENT24,canvas.width,canvas.height','skylineClip?gl.DEPTH_COMPONENT32F:gl.DEPTH_COMPONENT24,canvas.width,canvas.height');
 for(const z of ['depth','depth','v.z','z']){
   swap(','+z+'*1.00025-.18,'+z+');',",${skylineDepth('"+z+"')},"+z+");");
 }
 swap('depth*1.00025-.18+edge*.125',"${skylineDepth('depth',true)}");
 swap('gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)','gl.disable(gl.DEPTH_TEST);skylineDepthState();gl.clear(gl.DEPTH_BUFFER_BIT)');
 swap('renderer.render(scene,camera);','skylineDepthState();renderer.render(scene,camera);');
 swap('gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);','gl.enable(gl.DEPTH_TEST);skylineDepthState();gl.disable(gl.CULL_FACE);');
 // Keep rooftop paint and floor markers separated at intersections. Rail
 // supports were flush with the front of the connecting rail.
 swap('s*3.18,x+.424,.012,s*3.18+.045','s*3.18,x+.424,.018,s*3.18+.045');
 swap('box(s<0?-6:-.01,.91,4.7,s<0?0:6,.97,4.76,16,plate);','if(s<0)box(-6,.91,4.716,6,.97,4.762,16,plate);');
 // Avoid two flush boxes making up the ambulance roof cross.
 swap('box(-.963,2.98,-1.13,.963,3.02,-.56,16,red);','for(const side of [-1,1])box(side<0?-.963:.23,2.98,-1.13,side<0?-.23:.963,3.02,-.56,16,red);');
};
