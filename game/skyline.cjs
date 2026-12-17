// A continuous 360 degree sky. Paint once per GL context and reuse it for reflections.
function paintSunset(){
 const paper=document.createElement('canvas'),W=4096,H=1024,scale=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=W?1:.5;
 paper.width=W*scale;paper.height=H*scale;
 const g=paper.getContext('2d',{alpha:false});g.scale(scale,scale);
 const horizonY=650,rad=W/(2*PI),sx=W/2+.36*rad,sy=horizonY-.14*rad;
 let key=377;
 const random=()=>((key=(Math.imul(key,1664525)+1013904223)>>>0)/4294967296);
 const select=list=>list[floor(random()*list.length)];
 function rect(x,y,w,h,ink){g.fillStyle=ink;g.fillRect(x,y,w,h)}
 function ramp(gradient,stops){
  for(const [p,c] of stops)gradient.addColorStop(p,c);
  return gradient
 }
 function wash(a,b,stops){rect(0,a,W,b-a,ramp(g.createLinearGradient(0,a,0,b),stops))}
 function glow(x,y,w,h,color){
  g.save();g.translate(x,y);g.scale(w,h);
  const shade=ramp(g.createRadialGradient(0,0,0,0,0,1),[[0,color],[1,color.slice(0,7)+'00']]);
  rect(-1,-1,2,2,shade);g.restore()
 }
 function wrapAround(x,r,draw){
  draw();
  if(x-r<0||x+r>W){
   g.save();g.translate(x<W/2?W:-W,0);draw();g.restore()
  }
 }
 function brush(x,y,w,h,c){
  g.beginPath();g.moveTo(x,y);
  g.lineTo(x+w*.29,y-h*.29);g.lineTo(x+w*.71,y-h*.54);
  g.lineTo(x+w*.9,y-h*.18);g.lineTo(x+w,y);
  g.lineTo(x+w*.38,y+h*.44);g.lineTo(x+w*.24,y+h*.27);g.closePath();
  g.fillStyle=c;g.fill()
 }
 wash(0,721,[[0,'#282058'],[.28,'#594a9f'],[.49,'#9264bb'],[.62,'#d878b4'],
  [.72,'#fc8693'],[.82,'#ffa975'],[.91,'#ffd096'],[1,'#f3939c']]);
 glow(sx,550,1100,410,'#ff762abd');
 glow(sx,592,580,253,'#ffcb6ffe');
 glow(sx,575,287,141,'#ffef9de5');

 // Thin upper-air streaks follow the perspective of the lower cloud banks.
 for(let i=0;i<640;i++){
  let x=random()*W,y=90+random()*514,w=36+random()**2*399;
  let h=1+random()**3*13,c=select(['#ffaf9a21','#ffd59526','#ee9acc1a','#613c9422']);
  wrapAround(x,w,()=>{
   g.save();g.translate(x,y);g.rotate(sin((sx-x)/rad)*(635-y)*.00072);
   brush(-w*.5,0,w,h,c);g.restore()
  })
 }
 // Billows share a broken, nearly flat underside. Smaller caps overpaint their
 // sunlit edges, leaving a ragged peach rim on the side facing the light.
 function bank(x,y,width,height,opacity){
  const high=clamp((575-y)/240),lit=clamp(1-abs(sx-x)/720);
  const colors=high>.58?['#f390ae','#d069a4','#944b99','#583880']:
   y<504?['#ffbe98','#ff876e','#d65985','#843882']:
   ['#ffe097','#ffa862','#ed6372','#ae4b88'];
  const profile=[],lobes=[];
  for(let j=0;j<18;j++){
   let p=random();
   lobes.push([p,.067+.173*random(),(.22+.72*random())*sin(PI*p)])
  }
  const n=Math.ceil(width/2);
  for(let j=0;j<=n;j++){
   const u=j/n,edge=sin(PI*u);
   let peak=.17*edge;
   for(const [p,w,h] of lobes){
    const t=(u-p)/w;
    if(abs(t)<1)peak=Math.max(peak,h*(1-t*t))
   }
   profile.push([u*width,edge*(.085+.045*sin(u*22)+.019*sin(u*78)+random()*.021),
    Math.min(peak,edge*1.52)+edge*(.026*sin(u*93)+.035*sin(u*35)+.022*random())])
  }
  const angle=sin((sx-x)/rad)*(638-y)*.00078;
  const flecks=[];
  for(let i=0;i<width*.26;i++){
   const [u,base,top]=select(profile),v=random();
   flecks.push([u-width*.22*random(),height*mix(base,-top,v**2),
    width*(.018+random()**2*.26),1+random()**2*height*.092,select(colors),random()*.43])
  }
  wrapAround(x,width,()=>{
   g.save();g.translate(x,y);g.rotate(angle);g.translate(-width/2,0);
   for(let k=0;k<4;k++){
    const off=k*height*(x<sx?-.029:.029);
    g.beginPath();
    for(let [u,base,top] of profile)g.lineTo(u+off,height*(base-k*.038*top));
    for(let i=n;i>=0;i--){
     let [u,base,top]=profile[i];
     g.lineTo(u+off,-height*top*[1,.974,.925,.816][k])
    }
    g.closePath();g.fillStyle=colors[k];g.globalAlpha=opacity*[.94,.87,.82,.59+high*.34-lit*.33][k];g.fill()
   }
   for(const [u,v,w,h,c,a] of flecks){g.globalAlpha=opacity*a;brush(u,v,w,h,c)}
   g.restore()
  })
 }
 for(let i=0;i<48;i++){
  const x=random()*W,y=197+random()*261;
  bank(x,y,140+random()*520,18+random()*107,.34+random()*.57)
 }
 for(let i=0;i<72;i++){
  const x=random()*W,y=483+random()*146;
  if(abs(x-sx)>228)bank(x,y,68+random()*360,6+random()**2*63,.4+random()*.45)
 }
 for(const shape of [[1810,471,603,134,.94],[1581,540,513,103,.84],[1924,526,420,43,.81],
  [2139,489,294,33,.67],[1982,574,383,24,.64],[2207,601,254,14,.54],
  [2580,506,478,109,.93],[2534,558,413,48,.76],[2455,579,307,18,.58]])bank(...shape);

 // Bands of scattered light pierce the cloud cover above the disk.
 for(let i=0;i<30;i++){
  g.save();g.translate(sx,sy);g.rotate(-PI+.15+random()*(PI-.3));
  const length=196+random()*385,breadth=length*(.003+random()**2*.109);
  const ray=ramp(g.createLinearGradient(0,0,length,0),[[0,'#fff5b02a'],[1,'#fff5b000']]);
  g.beginPath();g.moveTo(0,0);g.lineTo(length,-breadth);g.lineTo(length,breadth);g.closePath();
  g.fillStyle=ray;g.fill();g.restore()
 }

 // Layered silhouettes with setbacks, lit side walls and antennae.
 function tower(x,base,w,h,ink,spire,layer){
  const top=base-h,side=w*(.18+random()*.29),lit=x<sx?x+w-side:x;
  const lights=[];
  if(layer>1)for(let row=4;row<h-3;row+=3)for(let col=2;col<w-1;col+=3){
   if(random()<.19)lights.push([col,row,select(['#ffcb915f','#ffdd8a81','#ffc18032','#8968bd66'])])
  }
  wrapAround(x,w,()=>{
   rect(x,top,w,h+3,ink);rect(lit,top,side,h,'#ff956348');
   rect(x+w*.22,top-3,w*.54,4,ink);
   if(spire){
    for(let i=1;i<=3;i++){
     const span=w*(1-.23*i),y=top-i*w*.34;
     rect(x+(w-span)*.5,y,span,w*.36,ink);
     rect(x+(w-span)*.5+(x<sx?span*.64:0),y,span*.36,w*.34,'#ffaf784f')
    }
    rect(x+w*.49,top-w*2.14,1,w*1.25,ink);
    rect(x+w*.49,top-w*2.14,1,1,'#fff6a7');
    for(let u=2;u<w;u+=3)rect(x+u,top,1,h*.53,'#33275a51')
   }
   for(const [col,row,ink] of lights)rect(x+col,top+row,1.7,1,ink)
  })
 }
 for(let layer=0;layer<4;layer++){
  const base=659+layer*17;
  const ink=['#c25e84','#994d80','#68447d','#3b346d'][layer];
  for(let x=0;x<W;){
   const w=3+layer*2+random()*(7+layer*4);
   const cluster=.74+.22*sin(x*.021)+.12*sin(x*.068);
   const gap=.48+.52*clamp(abs(x-sx)/169);
   const h=14+gap*cluster*(random()**2*(70+layer*14)+layer*3);
   tower(x,base,w,h,ink,h>54&&random()<.14,layer);
   x+=w*(.69+random()*.42)
  }
  if(layer===2)for(let x of [284,847,1179,1607,2014,2431,2696,3051,3829]){
   const w=x===2014?22:13+random()*7;
   tower(x,base,w,x===2014?142:81+random()*48,ink,true,layer)
  }
  glow(sx,647,449-layer*61,120,'#ff9e587c');
  wash(582,base,[[0,'#ffbc9700'],[1,layer<2?'#ffae8bd2':'#bf93bf91']])
 }
 glow(sx,sy,284,151,'#ff972449');glow(sx,sy,164,131,'#ffdf6ec4');
 glow(sx,sy,81,81,'#fff9abd8');glow(sx,sy,390,9,'#fff5bb70');
 g.fillStyle='#fffed3';g.beginPath();g.arc(sx,sy,31,0,2*PI);g.fill();
 for(let i=0;i<41;i++){
  const x=sx+(random()-.5)*415,y=sy+random()*57;
  brush(x-40,y,32+random()*127,1+random()**3*4,select(['#fff7b79a','#ffe09488','#ffc0655a']))
 }

 // Distorted reflections give way to cool violet as the view tilts down.
 const coast=710;
 wash(coast,H,[[0,'#b88db8'],[.23,'#7f6aa6'],[.7,'#494884'],[1,'#47467f']]);
 glow(sx,coast,538,174,'#ffad7aca');
 const mirror=document.createElement('canvas');
 mirror.width=paper.width;mirror.height=124*scale;
 mirror.getContext('2d').drawImage(paper,0,(124-coast)*scale);
 for(let i=0;i<124;i++){
  const offset=floor(random()*(2+i*.12)),j=1+random()*3;
  g.globalAlpha=.41*(1-i/124);
  g.drawImage(mirror,0,(123-i)*scale,W*scale,scale,offset,coast+i,W,j);
  if(offset)g.drawImage(mirror,(W-offset)*scale,(123-i)*scale,offset*scale,scale,0,coast+i,offset,j)
 }
 g.globalAlpha=1;
 for(let i=0;i<8800;i++){
  const x=random()*W,y=coast+random()**2*243,w=2+random()*42;
  const ink=select(['#ffcd981c','#30275f23','#ffd99722','#81438f19']);
  wrapAround(x,w,()=>rect(x,y,w,random()*1.6,ink))
 }
 for(let i=0;i<484;i++){
  const y=random()**2*161,x=sx+(random()-.5)*(121+y)*random(),w=2+random()*45;
  brush(x-w*.5,coast+y,w,random()*3,select(['#fff2ae98','#ffb86db3','#ff977281']))
 }
 wash(820,H,[[0,'#47467f00'],[1,'#47467f']]);
 const result=tex(paper);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 return result
}

module.exports=(replace,after,read,at)=>{
 after(420,'uniform float sunset;');
 after(425,`if(sunset>.5){
  float u=atan(plane.x,zz)+angle.x;
  float v=atan(yy,length(vec2(plane.x,zz)));
  gl_FragColor=texture2D(tex,vec2(.5+u*.159154943,.634765625-v*.636619772));
  return;
 }`);
 after(756,paintSunset.toString());
 replace(759,759,` if(isSunset())back=skyCache[3]??=paintSunset();
 else `+at(759).trim());
 after(2208,"if(p===bg)uf(bg,'sunset',isSunset()?1:0);");
};
