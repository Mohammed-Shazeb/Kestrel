// Isolated build. Never writes the production HTML, game source or host files.
const fs=require('fs'),path=require('path'),vm=require('vm'),root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
let html=read('../Kestrel-Open-Skies.html');
function swap(a,b){if(!html.includes(a))throw Error('Build input changed: '+a);html=html.replace(a,()=>b)}
swap("canvas.getContext('webgl',","canvas.getContext('webgl2',");
swap("!gl.getExtension('OES_texture_float')||","");
swap("gl.RGBA,4,64,0,gl.RGBA,gl.FLOAT,null","gl.RGBA32F,4,64,0,gl.RGBA,gl.FLOAT,null");
swap('gl.DEPTH_COMPONENT16','gl.DEPTH_COMPONENT24');
swap('Open Skies · Afterglow','Skyline');
html=html.replaceAll('AFTERGLOW','SKYLINE');
function section(a,b,body){const i=html.indexOf(a),j=html.indexOf(b,i+1);if(i<0||j<0)throw Error(a);html=html.slice(0,i)+body+html.slice(j)}
require('./movement.cjs')(swap,section,read);
require('./menu.cjs')(swap,section,read);
require('./combat.cjs')(swap,section,read);
html=html.replace("$('street').hidden=true;","");
// Bundle only the Three.js exports referenced by the renderer and rig.
const uses=new Set(['Vector3','Quaternion','Matrix4','Euler',...Array.from(read('city.js').matchAll(/\bT\.(\w+)/g),m=>m[1])]);
const three='/* '+fs.readFileSync(path.resolve(path.dirname(require.resolve('three')), '../LICENSE'),'utf8')+' */\n'+require('esbuild').buildSync({
  stdin:{contents:'export {'+[...uses].join(',')+'} from "three";',resolveDir:root},bundle:true,write:false,
  minify:true,legalComments:'inline',target:'es2020',format:'iife',globalName:'Engine',platform:'browser'
}).outputFiles[0].text;
// Reuse the full Three.js math implementation for skinning in this build.
const rigStart=html.indexOf('var RigMath=(()=>'),rigEnd=html.indexOf('// Import the packed',rigStart);
if(rigStart<0||rigEnd<rigStart||!html.slice(rigStart,rigEnd).trim().endsWith('})();'))throw Error('Check rig boundary');
html=html.slice(0,rigStart)+'const RigMath=SkylineThree;\n'+html.slice(rigEnd);
const src='let skylineTour=false;\n'+read('city.js').replace(/\/\* (\w+\.(?:glsl|js)) \*\//g,(_,f)=>read(f));
swap('function paint(cam,time,speed,dt){',`const SkylineThree=(()=>{\n${three}\nreturn Engine})();\n${src}\nfunction paint(cam,time,speed,dt){`);
swap('pilot.draw(pilotView,dt);',`drawSkyline(cam);
if(!skylineTour)pilot.draw(pilotView,dt);`);
swap('observeFrame(real);',`observeFrame(real);
 if(skylineTour){renderTour(dt);return}
 const tourDisabled=state!=='ready'||!!arc||optionsOpen||mapOpen;
 if($('skyTour').hidden!==tourDisabled)$('skyTour').hidden=tourDisabled;
 `);
swap('</body>',read('tour.html')+'</body>');
swap('uniform float openCity;', 'uniform float openCity;uniform vec4 swimmer;uniform vec4 currentFlow;');
swap("uf(world,'detail',tier);",`uf(world,'detail',tier);
if(route?.water){
 uf(world,'swimmer',route.x,route.z,elapsed-route.splashAt,route.swimSpeed);
 uf(world,'currentFlow',sin(route.theta),cos(route.theta),route.stroke,1);
}else uf(world,'currentFlow',0,0,0,0);`);
swap('if(k==48.){',`if(k==12. && currentFlow.w>.5){
 vec2 delta=wp.xz-swimmer.xy;
 float r=length(delta),age=swimmer.z,drive=swimmer.w;
 float aft=-dot(delta,currentFlow.xy);
 float across=dot(delta,vec2(currentFlow.y,-currentFlow.x));
 float noise=sin(wp.x*19.+wp.z*7.+clock*4.)*sin(wp.z*22.-clock*3.);
 float crest=abs(across)-.26-max(0.,aft)*.31+.064*noise;
 float wake=exp(-abs(crest)*9.)*smoothstep(-.6,.4,aft)*(1.-smoothstep(.7,4.2,aft))*drive;
 float impact=exp(-abs(r-age*2.4-.25)*8.)*(1.-smoothstep(.06,1.4,age));
 float ripple=pow(.5+.5*cos(17.*r-6.*clock+noise),5.)*(1.-smoothstep(.26,1.63,r));
 float foam=clamp((wake+.84*impact+.42*ripple)*(.72+.28*noise),0.,1.);
 c=mix(c,night?vec3(.46,.68,.87):vec3(.78,.94,1.),foam);
}
if(k==48.){`);
require('./depth.cjs')(swap,section,read);
for(let m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
fs.writeFileSync(path.join(root,'Kestrel-Skyline.html'),html);console.log('Built Skyline',html.length);
