module.exports=(replace,after,read,at)=>{
 replace(3,3,'<title>Kestrel | Open Skies · Afterglow</title>');
 replace(224,224,at(224).replace('MANHATTAN  /  OPEN SKIES','OPEN SKIES &nbsp; / &nbsp; AFTERGLOW'));
 replace(3787,3787,at(3787).replace('MANHATTAN  /  OPEN SKIES','OPEN SKIES  /  AFTERGLOW'));
 replace(1164,1164," let far=dist>[155,259,368][tier]||a.y>288;");
 // Keep roof caps flush with their walkable heights and prevent coplanar
 // column tops from shimmering as the camera orbits a corner.
 replace(1578,1578,at(1578).replace('X,H,b','X,kind===1?H+.35:H,b'));
 replace(1586,1586,at(1586).replace('H+.35','H+.31'));
 replace(1587,1587,at(1587).replace('H+.41','H+.35'));
 replace(1607,1607,at(1607).replace('16,steel,11','16.25,steel,11.25'));
 // Soft grounding on the actual receiving surface also covers the small
 // clearance between the masonry and the collision skin on old rooftops.
 after(478,'uniform vec3 contact;');
 after(2212,`uf(world,'contact',route?route.x:p.x,inArena()?-400:p.y-1,route?route.z:p.z);`);
 after(678,`
 if(city&&d<29.&&(k==10.||k==11.||k==16.)){
   vec3 foot=wp-contact;
   float shadow=1.-smoothstep(.0,1.36,abs(foot.y));
   shadow*=exp(-dot(foot.xz,foot.xz)*3.48);
   c=mix(c,vec3(.061,.037,.129),.69*shadow);
 }
 if((k==11.||k==16.)&&st.z-k>.08&&d<215.){
   vec2 v=q-.5;
   vec2 e=.5-abs(v);
   float edge=min(e.x,e.y);
   float close=1.-smoothstep(58.,135.,d);
   float lip=1.-smoothstep(.014,.034,edge);
   vec3 metal=mix(vec3(.119,.097,.206),vec3(.49,.30,.39),sun);
   if(!day)metal*=.53;
   if(k==11.&&st.z-k<.19){
     float r=length(v);
     float bowl=1.-smoothstep(.341,.37,r);
     float rim=smoothstep(.32,.36,r)*(1.-smoothstep(.364,.39,r));
     float blade=.5+.5*cos(7.*atan(v.y,v.x+.000001)+clock*4.+r*6.);
     float grill=smoothstep(.38,.47,abs(fract(v.x*26.)-.5));
     float hub=1.-smoothstep(.072,.086,r);
     float a=.18+.21*blade+.34*close*grill+.53*hub;
     c=mix(c*.8+.09,metal*a,bowl)+vec3(.49,.32,.21)*rim;
   }else{
     vec2 px=k==16.?vec2(fract(q.x*3.),q.y):fract(q*vec2(6.,5.));
     vec2 g=min(px,1.-px);
     float louver=smoothstep(.036,.051,g.x)*smoothstep(.12,.154,g.y);
     float fin=k==16.?.27+.22*cos(px.y*78.):.72;
     c=mix(metal*1.04,metal*fin,louver*(.64+.36*close));
     if(k==16.)c+=vec3(.39,.18,.077)*(1.-smoothstep(.018,.033,abs(q.y-.124)));
   }
   c+=vec3(.26,.135,.084)*lip;
 }`);
 // Dry pigment and colour separation are screen-space accents. The structural
 // colours, reflections and lighting are evaluated in the scene shaders.
 after(695,`uniform float ink,quiet;
 uniform sampler2D tooth;
 float lightness(vec3 v){return dot(v,vec3(.26,.61,.13));}`);
 after(714,`
 if(ink>.5){
   float l=lightness(c);
   vec3 edgeUV=vec3(pixel,0.);
   vec3 px=texture2D(tex,uv+1.27*edgeUV.xz).rgb;
   vec3 py=texture2D(tex,uv+1.27*edgeUV.zy).rgb;
   float stencil=smoothstep(.16,.56,abs(l-lightness(px))+abs(l-lightness(py)));
   vec3 dry=texture2D(tooth,gl_FragCoord.xy/512.).rgb;
   // The brightest ink bleeds over neighbours. Dark lines hold their shape.
   c+=glow*vec3(.132,.089,.068);
   c=mix(c,vec3(.057,.037,.115),.27*stencil*(1.-smoothstep(.39,.70,l)));
   float rim=clamp((d-.018)*2.45,0.,1.);
   if(detail>.5&&quiet<.5){
     vec2 ch=r*pixel*rim*3.6;
     vec3 split=vec3(texture2D(tex,uv+ch).r,c.g,texture2D(tex,uv-ch).b);
     c=mix(c,split,rim*.33);
     float paper=dot(dry.rg-vec2(.5),vec2(.047,.054));
     c+=paper*(.46+.54*smoothstep(0.,.38,l))+.014*grain;
     c-=vec3(.023,.026,.019)*dry.b*(1.-smoothstep(.13,.43,l));
   }
   c=(c-.35)*1.038+.35;
   c=mix(vec3(lightness(c)),c,1.074);
   c*=1.038-.46*d;
   c+=vec3(.025,.011,.051)*(1.-smoothstep(.05,.38,l));
   gl_FragColor=vec4(c,1.);return;
 }`);
 after(2228,`uf(post,'ink',isSunset()?1:0);uf(post,'quiet',prefs.reducedFX?1:0);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,cityBrush||back);gl.uniform1i(loc(post,'tooth'),5);`);
 after(1427,`box.toggleAttribute('data-pin',!!pin);`);
 after(3784,`document.body.toggleAttribute('data-flight',cityMode()&&state==='playing');document.body.removeAttribute('data-peek');`);
 after(4174,`addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&route&&state==='playing'&&!e.buttons&&(e.movementX||e.movementY))document.body.setAttribute('data-peek','')});`);
 after(4174,`const zipButton=document.createElement('button');zipButton.id='zipPad';zipButton.className='touch extraTouch';zipButton.textContent='ZIP';$('mobile').appendChild(zipButton);`);
}
