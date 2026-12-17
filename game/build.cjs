// Line coordinates are pinned to the supplied edition. Keep the original markup and art verbatim.
const fs=require('fs'),path=require('path'),vm=require('node:vm'),crypto=require('node:crypto');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const source=read('original.html').replace('__FACADE__',fs.readFileSync(path.join(__dirname,'facade.webp')).toString('base64')).split(/\r?\n/),at=n=>source[n-1];
if(!at(4085).includes('function loop(')||!at(4210).includes('</html>'))throw Error('Unexpected source revision');
const patches=new Map(),post=new Map();
function replace(i,j,s){
 for(let k=i;k<=j;k++){if(patches.has(k))throw Error('Overlapping edits at '+k);patches.set(k,k===i?s:'')}
}
function after(i,s){post.set(i,(post.get(i)||'')+'\n'+s)}
const development=process.argv.includes('--partial');
for(const n of ['movement','audio','neighborhood']){
 if(development&&!process.argv.includes(n))continue;
 require('./'+n+'.cjs')(replace,after,at,read)
}
require('./integrate.cjs')(replace,after,read,at,development);
after(2231,read('strand.js'));
after(2231,read('turn.js'));
after(4009,read('boom.js'));
for(const file of ['citypaint','skyline','print','boroughs','manhattan','newyork'])require('./'+file+'.cjs')(replace,after,read,at);
let assets='';
for(let low of [false,true]){
 const root=low?'../LOD1/':'../';
 let manifest=JSON.parse(read(root+'character-manifest.json'));
 for(let i=0;i<2;i++){
   let rec=manifest.actors[i],bytes=fs.readFileSync(path.join(__dirname,root,rec.file));
   if(crypto.createHash('sha256').update(bytes).digest('hex')!==rec.sha256)throw Error('Mismatched model '+rec.file);
   assets+='<script type="application/octet-stream" id="'+['relay','prism'][i]+(low?'-low':'')+'">'+bytes.toString('base64')+'</script>\n'
 }
}
after(254,assets);
// Embed the short cuts in the file so local playback never needs fetch or a server.
const clips=JSON.parse(read('recordings/manifest.json'));
const bank={};
for(const [id,{file,text,duration}] of Object.entries(clips)){
 const bytes=fs.readFileSync(path.join(__dirname,'recordings',file));
 if(!bytes.length||!(duration>0)||typeof text!=='string')throw Error('Invalid recording '+id);
 bank[id]={text,duration,mp3:bytes.toString('base64')};
}
for(const id of ['web','relayWoo','prismGo'])if(!bank[id])throw Error('Missing recording '+id);
after(254,'<script type="application/json" id="recordings">'+JSON.stringify(bank).replace(/</g,'\\u003c')+'</script>');
after(2959,read('foley.js')+'\n'+read('soundstage.js'));
const html=source.map((s,i)=>(patches.get(i+1)??s)+(post.get(i+1)||'')).join('\n');
let i=0;
for(const block of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(block[1],{filename:'section-'+(++i)});
if(i!==3)throw Error('Missing script section');
const out=development?'checks/test.html':'Kestrel-Open-Skies.html';
fs.writeFileSync(path.resolve(__dirname,'..',out),html);
console.log(out,html.length,'characters');
