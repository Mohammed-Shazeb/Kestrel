// New York scenery. All moving geometry is rendered by the world program.
const fs=require('fs'),path=require('path');
module.exports=(replace,after,read,at)=>{
 const picture=name=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,name+'.png')).toString('base64');
 after(757,"const shopArt=new Image;shopArt.src='"+picture('storefronts')+"';");
 replace(644,650, `if((k>=30.&&k<34.)||k==96.||k==97.){
    float id=k>90.?k-92.:k-30.;
    vec2 uv=vec2(.5,.5)+.977*(q-.5);
    vec2 tile=vec2((mod(id,2.)+uv.x)*.5,.5+(floor(id*.5)+uv.y)/6.);
    c=texture2D(cityPrints,tile,-.52).rgb;
    if(day)c*=.79+.29*sun;
    if(night)c*=vec3(.46,.52,.66)+smoothstep(.37,.91,c.r)*vec3(.87,.78,.61);
 }`);
 after(757,"const showArt=new Image,wallArt=new Image;showArt.src='"+picture('broadway')+"';wallArt.src='"+picture('masonry')+"';\n"+read('displays.js'));
 after(478,'uniform sampler2D showAtlas,wallAtlas;uniform float marqueeTime;');
 after(678,read('avenues.glsl'));
 after(685,'if(k>=73.&&k<=88.)haze*=.41;');
 after(2213,`
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,wallMap??=streetTexture(wallArt));
   gl.uniform1i(loc(world,'wallAtlas'),1);
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,showMap??=streetTexture(showArt));
   gl.uniform1i(loc(world,'showAtlas'),6);
   uf(world,'marqueeTime',prefs.reducedMotion?0:time);
 `);
 after(1059,read('plaza.js')+'\n'+read('duffy.js')+'\n'+read('districts.js'));
 // Consume the original rooftop draw to leave all seeded blocks downstream intact.
 after(1567,`
 if(i===1&&s>0&&l===0){rnd();duffySquare();continue}
 `);
 after(1637,`
 if(i<=3&&l<2)theatreRow(s,l,i,x,X,a,b,g,H);
 if(l>0&&i>=15&&i<=19&&kind<2)warehouseFront(x,X,a,b,blocks.at(-1).h,92);
 if(l>0&&i>=5&&i<=8&&kind<2)warehouseFront(x,X,a,b,blocks.at(-1).h,90);
 `);
 // Give the expanded boroughs characteristic street walls and roofs. Bake
 // collision once during map construction, never during LOD switches.
 after(1086,`
 const district=blockStyle(x,z,rand);
 if(district===91){height=18+Math.floor(rand(4)*3)*3.15;high=false;kind=0}
 if(district===89||district===92){height=22+Math.floor(rand(4)*8)*3.55;high=false;kind=1}
 if(district===90)kind=0;
 // Residential blocks step down away from transit corridors and the harbor.
 if((z>1570||z< -1430)&&!high&&district!==90){
   const arterial=i%5===0||j%6===0;
   height=(arterial?9:4)*3.25+floor(rand(91)*(arterial?9:4))*3.25;
 }
 if(z<0&&z> -1300&&x>1540&&x<1900&&rand(51)>.47)height=63+rand(43)*86;
 obj.arch=district;
 `);
 after(1092,'if(obj.arch)districtVolumes(obj);');
 replace(1089,1089,'if((high||rand(6)<.31)&&(!district||district===90)){');
 after(1124,'if(obj.arch)districtShell(obj,rich);');
 after(1155,'if(rich&&obj.arch)districtStreet(obj);');
 after(1640,read('queens.js')+'\n'+read('nyLandmarks.js'));

 after(1702,'bakeLandmarks();');
 after(1174,'for(const m of nyViews)if(abs(a.x-m.x)<range+m.r&&abs(a.z-m.z)<range+m.r)draw(m.b,m.n,0);');
 replace(235,235,'<div class="actions"><button id="play">Free flight</button><button id="squareStart">Times Square</button><button id="street" aria-label="Start on Broadway">Broadway</button></div>');
 after(213,`#panel #squareStart,#panel #street{font:700 clamp(12px,1vw,18px) Arial;padding:.68em .2em;white-space:nowrap;color:white}
 #panel #squareStart:hover,#panel #street:hover{color:var(--gold)}
 #panel #choices .actions{justify-content:space-between;gap:4px}
 @media(max-width:420px),(max-height:540px){#panel #choices #play{font-size:14px;padding:.8em .7em}#panel #squareStart,#panel #street{font-size:12px}}`);
 after(3804,`
 $('squareStart').onclick=()=>{
   if(!back)return;
   streetStart();
   route.x=38;route.z=87.7;route.dz=p.v=0;
   refreshFlight(route);p.y=levelAt(route.x,route.z,200,route.near)+1;
   camera(1);tip('Times Square   /   Broadway & 47th',2.2)
 };`);
};
