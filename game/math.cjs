const fs=require('fs'),path=require('path');
const {outputFiles:[file]}=require('esbuild-wasm').buildSync({stdin:{contents:"export { Vector3, Matrix4, Quaternion, Euler } from 'three'",resolveDir:process.cwd()},minify:true,write:false,bundle:true,format:'iife',globalName:'RigMath',legalComments:'none'});
fs.writeFileSync(path.join(__dirname,'math.js'),'/* '+fs.readFileSync('node_modules/three/LICENSE','utf8')+' */\n'+file.text);
