const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
for(let i of [1,2]){
 const file='public/'+fs.readdirSync('public').find(x=>x.startsWith('play'+i));
 let s=read('../Kestrel-Rivals/'+file);
 function sub(a,b){if(!s.match(a instanceof RegExp?a:/$/)||typeof a==='string'&&!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
 if(i===1){
 sub('function program(v,f){',`const jitterPrograms=[];
function program(v,f){
const jitter=v.includes('gl_Position')&&v.includes('gl_Position=vec4')&&v.includes('mat2(');
if(jitter)v='uniform vec2 subpixel;\\n'+v.replace(/void main\\s*\\(/,'void sceneMain(')+'\\nvoid main(){sceneMain();gl_Position.xy+=2.*subpixel*gl_Position.w;}';
`)
 sub('throw Error(gl.getProgramInfoLog(p));return p','throw Error(gl.getProgramInfoLog(p));if(jitter)jitterPrograms.push(p);return p')
 sub('const post=program(flat,',read('pipeline.txt').replace('ENV_DATA',read('env.txt'))+'\nconst post=program(flat,')
 sub('depth=gl.createRenderbuffer(),color=tex()', 'depth=gl.createTexture(),color=tex()')
 sub(/gl\.bindRenderbuffer\(gl.RENDERBUFFER,depth\);gl\.renderbufferStorage[^;]+;gl\.framebufferRenderbuffer[^;]+;/,'lensFX.resize();')
 sub('2D,color);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);','2D,color);gl.texImage2D(gl.TEXTURE_2D,0,lensFX.hdr?gl.RGBA16F:gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,lensFX.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);')
 sub('gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.disable(gl.DEPTH_TEST);','lensFX.begin();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.disable(gl.DEPTH_TEST);')
 sub('gl.disable(gl.DEPTH_TEST);if(tier>0){gl.bindFramebuffer(gl.FRAMEBUFFER,bframe);','gl.disable(gl.DEPTH_TEST);const resolved=lensFX.run(cam,dt);if(tier>0){gl.bindFramebuffer(gl.FRAMEBUFFER,bframe);')
 sub("uf(post,'clock',time);fullscreen(color)","uf(post,'clock',time);fullscreen(resolved)")
 sub(/if\(speed>\.25\)\{\s*vec3 blurred=[^}]+}/,'')
 sub('float lightness(vec3 v)',`vec3 film(vec3 c){
 vec3 x=max(vec3(0.),c);x=x*x*.76;
 vec3 f=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 return mix(clamp(c,0.,1.),sqrt(max(f,vec3(0.))),.45);
}
float lightness(vec3 v)`)
 let start=s.indexOf('const post=program(flat,'),end=s.indexOf('`);',start);
 s=s.slice(0,start)+s.slice(start,end).replaceAll('gl_FragColor=vec4(c,1.)','gl_FragColor=vec4(film(c),1.)').replace('grain*.034+dots*.014','grain*.009+dots*.002').replace('grain*.018','grain*.006').replace('?.052:.30','?.115:.20')+s.slice(end);
 sub('const uniforms={repeatZone:',`const pixels=new Uint8Array(256*256*4);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 let t=(x+256*y)*4,noise=Math.sin(x*12.9898+y*78.233)*43758.5453;noise-=Math.floor(noise);
 pixels[t]=128+24*(noise-.5)+22*Math.sin(x*.392699);
 pixels[t+1]=128+21*(noise-.5)+14*Math.cos(y*.785398);
 pixels[t+2]=98+noise*74+23*Math.sin(y*.098175);pixels[t+3]=255;
 }
 const surface=new T.DataTexture(pixels,256,256);
 surface.wrapS=surface.wrapT=(T.RepeatWrapping??1000);surface.generateMipmaps=true;surface.magFilter=(T.LinearFilter??1006);surface.minFilter=(T.LinearMipmapLinearFilter??1008);surface.needsUpdate=true;
 const uniforms={surfaceMap:{value:surface},subpixel:{value:new T.Vector2()},repeatZone:`)
 sub('attribute vec4 desc;','uniform vec2 subpixel;attribute vec4 desc;')
 sub("skylineDepth('z')},z);\n }`,\n fragmentShader:".replaceAll('\n','\n'),"skylineDepth('z')},z);gl_Position.xy+=2.*subpixel*z;\n }`,\n fragmentShader:")
 sub('uniforms.eye.value.set(a.x','uniforms.subpixel.value.set(...lensFX.jitter);uniforms.eye.value.set(a.x')
 sub('uniform sampler2D blocksMap;', 'uniform sampler2D blocksMap,surfaceMap;')
 sub('vec3 glassRay=R;',`vec3 surfaceData=texture2D(surfaceMap,xy*.18).rgb;
    float wetRough=mix(.13,.39,surfaceData.b);
    vec3 paneNormal=normalize(N+vec3(N.z,0.,-N.x)*(surfaceData.x-.5)*.081+vec3(0.,(surfaceData.y-.5)*.065,0.));
    vec3 glassRay=reflect(-V,paneNormal);`)
 sub('float fres=pow(max(0.,1.-abs(dot(N,V))),3.);',`float fres=.042+.958*pow(max(0.,1.-abs(dot(paneNormal,V))),5.);
    float nh=max(0.,dot(paneNormal,normalize(sun+V)));
    float a2=pow(wetRough,4.);
    float ggx=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)+.00001);
    reflection=mix(reflection,haze,.14*wetRough)+warm*min(1.6,ggx*.018)*lit*light*(night?0.:1.);`)
 }else{
 sub('float gloss=1.-properties.x;',`float gloss=1.-clamp(properties.x+(properties.y>0.?(texture2D(grain,uv).r-.5)*.24:0.),.08,.99);`)
 }
 if(i===1){
 sub("shader(gl.FRAGMENT_SHADER,'precision highp float;","shader(gl.FRAGMENT_SHADER,(modern?'#version 300 es\\n#define varying in\\n#define texture2D texture\\nout highp vec4 resultColor;\\n#define gl_FragColor resultColor\\n':'')+'precision highp float;")
 sub('let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v))',"const modern=f.includes('finishMap');if(modern)f=f.replaceAll('patch','tilePatch');if(modern)v='#version 300 es\\n#define attribute in\\n#define varying out\\n'+v;let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v))")
 sub('const world=program(',read('finish.txt')+'\nconst world=program(')
 sub('uniform sampler2D fleet;', 'uniform sampler2D finishMap;uniform sampler2D fleet;')
 sub('c=mix(c,fog,haze*.94);',read('street.txt')+'\nc=mix(c,fog,haze*.94);')
 sub("uf(p,'cam',w/h,f,pitch,roll);","if(p===world)bindFinish();uf(p,'cam',w/h,f,pitch,roll);")
 }
 if(i===1){
 // Positive camera Z reverses the projected winding of the unit boxes.
 sub('side:T.DoubleSide,depthFunc:skylineClip','side:(T.BackSide??1),depthFunc:skylineClip')
 sub('renderer.sortObjects=false','renderer.sortObjects=true')
 sub('group.main.visible=visible;','group.main.visible=visible;if(visible)group.main.renderOrder=Math.floor(dist);')
 sub('group.relief.visible=true;', 'group.relief.renderOrder=Math.floor(dist)+1;group.relief.visible=true;')
 sub('2360000,5400000','1555200,1679616')
 sub('1.12,1.62','1.06,1.25')
 sub('tier===1?1.48:2.25','tier===1?1.18:1.45')
 // Velocity is already normalized to frame duration.

 }
 fs.writeFileSync(file,s)
}








