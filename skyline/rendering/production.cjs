const fs=require('fs'),crypto=require('crypto'),path=require('path');
const src='../skyline/cloud/rivals-public',out='../skyline/cloud/lens-public';
fs.cpSync(src,out,{recursive:true});
const build=fs.readFileSync('build.cjs','utf8')
.replace("const file='public/'+fs.readdirSync('public').find(x=>x.startsWith('play'+i));","const file=out+'/'+fs.readdirSync(src).find(x=>x.startsWith('play'+i));")
.replace("let s=read('../Kestrel-Rivals/'+file);","let s=read(src+'/'+path.basename(file));")
.replace('fs.writeFileSync(file,s)','const name="play"+i+"-"+crypto.createHash("sha256").update(s).digest("hex").slice(0,12)+".js"; fs.writeFileSync(out+"/"+name,s); fs.unlinkSync(file); const index=out+"/index.html";fs.writeFileSync(index,read(index).replaceAll(path.basename(file),name));');
eval(build);
const config=JSON.parse(fs.readFileSync('../skyline/cloud/wrangler.rivals.json','utf8'));
config.assets.directory='./lens-public';
fs.writeFileSync('../skyline/cloud/wrangler.lens.json',JSON.stringify(config,null,2));
