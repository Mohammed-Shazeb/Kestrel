const fs=require('fs'),cp=require('child_process');
for (let f of process.argv.slice(2)){
 const r=cp.spawnSync(process.execPath,f==='preview'?['skyline/action.cjs','--film']:['skyline/'+f+'.cjs'],{windowsHide:true,encoding:'utf8',timeout:160000});
 fs.writeFileSync('skyline/checks/'+f+'.log',r.stdout+'\n'+r.stderr);
 console.log(f,r.status,r.error?.message||'',r.status===0?r.stdout.slice(-160):r.stdout.slice(0,220)+r.stderr.slice(0,430));if(r.status!==0)process.exitCode=1
}
