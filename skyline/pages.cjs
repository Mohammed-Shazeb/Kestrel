// Produce an isolated static release from the exact standalone build.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),dir=path.join(__dirname,'dist');
require('./build.cjs');
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,12);
const files=new Map();
function asset(name,ext,bytes){
 const url=name+'-'+hash(bytes)+'.'+ext;
 files.set(url,bytes);return url
}
let html=fs.readFileSync(path.join(root,'Kestrel-Skyline.html'),'utf8');
html=html.replace(/<script type="application\/octet-stream" id="([^"]+)">([^<]+)<\/script>/g,(_,id,s)=>{
 const url=asset(id,'glb',Buffer.from(s,'base64'));
 return '<script type="application/octet-stream" id="'+id+'" data-src="'+url+'"></script>'
});
for(const name of ['storefronts','broadway','masonry']){
 const original=fs.readFileSync(path.join(root,'game',name+'.png')).toString('base64');
 const src=asset(name,'webp',fs.readFileSync(path.join(root,'game','web',name+'.webp')));
 if(!html.includes(original))throw Error('Art mismatch');
 html=html.replace('data:image/png;base64,'+original,src)
}
html=html.replace(/<head>/i,'<head><link rel="icon" href="data:,">');
let n=0;
html=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,body)=>'<script src="'+asset('play'+(++n),'js',Buffer.from(body))+'"></script>');
files.set('index.html',Buffer.from(html));
files.set('404.html',Buffer.from('<!doctype html><meta charset=utf-8><title>Not found</title><a href="/">Return to Kestrel</a>'));
if(files.size>20000||files.size!==13)throw Error('Check export inventory '+files.size);
fs.mkdirSync(dir,{recursive:true});
fs.mkdirSync(path.join(__dirname,'checks'),{recursive:true});
const inventory=path.join(__dirname,'checks','pages-files.json');
if(fs.existsSync(inventory))for(const name of Object.keys(JSON.parse(fs.readFileSync(inventory)))){
 if(!files.has(name)&&/^[a-z0-9-]+-[a-f0-9]{12}\.(js|glb|webp)$/.test(name))fs.rmSync(path.join(dir,name),{force:true})
}
for(const [file,b] of files){
 if(b.length>25*1024**2)throw Error('Oversize '+file);
 fs.writeFileSync(path.join(dir,file),b)
}
if(fs.readdirSync(dir).some(f=>!files.has(f)))throw Error('Unexpected files in dist-pages');
const sizes=Object.fromEntries([...files].map(([k,v])=>[k,v.length]));
fs.writeFileSync(inventory,JSON.stringify(sizes,null,2));console.log(sizes);
