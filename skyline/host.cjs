const fs=require('fs'),http=require('http'),path=require('path');
module.exports=async function host(){
 const inventory=JSON.parse(fs.readFileSync('skyline/checks/pages-files.json'));
 let server=http.createServer((req,res)=>{
   let name=req.url.slice(1)||'index.html',dir='skyline/dist';
   if(!Object.hasOwn(inventory,name)){res.statusCode=404;name='404.html'}
   const file=path.resolve(dir,name);
   res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',webp:'image/webp',glb:'model/gltf-binary'})[name.split('.').pop()]);
   res.setHeader('Content-Length',fs.statSync(file).size);
   res.setHeader('Cache-Control','public, max-age=3600');
   fs.createReadStream(file).pipe(res)
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()}
}
