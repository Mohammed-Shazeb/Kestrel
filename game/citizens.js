// Shared street cast. Close-up models use curved silhouettes and tailored
// layers. Distant walkers share the same proportions and joint coordinates.
function pedestrian(i,near){
 const color=hex=>[0,2,4].map(k=>parseInt(hex.slice(k,k+2),16)/255);
 const dye=(h,f)=>h.map(x=>x*f);
 const coat=color(['273756','d98c24','ae293b','186760','dfbfa6','764565','316794','425046','b85630',
   '263b35','9d9385','375172','80253d','242139','e3a728','aacebd','44515c','6a836b'][i]);
 const skin=color(['efb28d','91583a','d48d66','704333','ffcc9a','be7346','ce9778'][i%7]);
 const hair=color(['2a1d22','1b151b','44281c','21191a','9c6439','352429','54372c','cb9e6a','31191a'][i%9]);
 const pant=color(['242634','263751','484454','23212a','425872','544238'][i%6]);
 const sole=color('e6ded1'),shoe=i%4===1?sole:i%4===2?color('81382c'):color('221f29');
 const trim=i%3===1?color('121d29'):i%3===2?color('edd6b1'):color('d86732');
 const shape=[.97,1.05,.95,1.07,.96,1.02][i%6],wide=i%4===1?1.1:i%4===2?.9:1;
 const count=near?10:6;
 function ring(x,z,rows,c,joint=0,n=count){
   // Each row holds height, half width, half depth, forward shift, tone.
   let last;
   for(const [y,w,d,dz=0,tone=1] of rows){
     const next=[];
     for(let j=0;j<n;j++){
       const a=j*PI*2/n,lit=tone*(.85+.15*cos(a-.67)+.05*sin(a));
       next.push([x+cos(a)*w,y,z+sin(a)*d+dz,joint,shape,43,c[0]*lit,c[1]*lit,c[2]*lit])
     }
     if(last)for(let j=0;j<n;j++){
       const k=(j+1)%n;
       verts.push(...last[j],...last[k],...next[k],...last[j],...next[k],...next[j])
     }
     last=next
   }
 }
 function strip(x,y,z,w,h,d,c,bone=0){
   const start=verts.length;box(x-w,y-h,z-d,x+w,y+h,z+d,16,c,16,dye(c,1.13));
   for(let k=start;k<verts.length;k+=9){verts[k+3]=bone;verts[k+4]=shape;verts[k+5]=43}
 }
 const long=i%6===4||i%6===0,zip=i%3!==0;
 const shell=long?.793:.882;
 ring(0,0,[[shell,.212*wide,long?.192:.153,0,.76],[.971,.196*wide,.147],[1.103,.16*wide,.118],
   [1.32,.198*wide,.14,.009],[1.408,.212*wide,.116],[1.474,.102,.09,0,1.24]],coat);
 ring(0,.02,[[1.423,.078,.074],[1.58,.069,.075,0,.78]],skin);
 ring(0,.031,[[1.508,.045,.054,.041,.74],[1.55,.083,.084,.014],[1.622,.104,.103],
   [1.716,.096,.105],[1.766,.03,.04]],skin);
 ring(0,.014,[[1.662,.114,.116],[1.738,.112,.112],[1.791,.067,.083],[1.799,0,0]],hair);
 if(i%4===2||i%4===0)ring(0,-.053,[[i%4===2?1.373:1.54,.102,.054],
   [1.64,.117,.067],[1.738,.09,.082]],hair);
 for(const s of [-1,1]){
   const x=s*.091*wide;
   ring(x,0,[[.435,.064,.071,0,.76],[.563,.074,.084],[.845,.087,.108],[.981,.086,.101]],pant,s,near?8:5);
   ring(x,0,[[.105,.051,.053],[.318,.068,.073,-.011],[.478,.064,.071],[.514,.045,.054]],pant,s*2,near?8:5);
   ring(x,.051,[[.014,.066,.137],[.08,.073,.139],[.136,.062,.082,-.045],[.16,.046,.055,-.05]],shoe,s*2,8);
   if(near)ring(x,.051,[[.005,.071,.139],[.033,.074,.142]],sole,s*2,8);
   const ax=.219*s*wide;
   ring(ax,0,[[1.045,.05,.052,-.026],[1.21,.064,.068,-.009],[1.372,.072,.075],
     [1.415,.055,.058],[1.432,0,0]],coat,s*3,near?8:5);
   ring(ax,-.026,[[.832,.045,.047],[1.014,.061,.059],[1.119,.049,.052]],coat,s*4,near?8:5);
   ring(ax,-.026,[[.702,.022,.024],[.746,.037,.048],[.854,.032,.036]],skin,s*4,6);
   if(!near)continue;
   ring(ax,-.026,[[.81,.046,.048],[.857,.049,.05]],dye(coat,.59),s*4,8);
   ring(s*.1,.032,[[1.561,.012,.018],[1.608,.019,.02],[1.629,.01,.011]],skin,0,6);
   strip(s*.042,1.619,.13,.02,.006,.005,coal);
   strip(s*.042,1.641,.128,.023,.004,.006,hair);
   if(i%5===3){
     strip(s*.045,1.619,.139,.038,.021,.008,ink);
     strip(s*.043,1.632,.149,.023,.002,.002,steel)
   }
   if(i%4===3){
     strip(s*.129,1.282,.106,.017,.13,.013,dye(coat,.45));
     strip(s*.129,1.379,.009,.017,.035,.113,dye(coat,.45))
   }
 }
 if(near){
   ring(0,.129,[[1.576,.013,.017],[1.588,.02,.029],[1.627,.009,.005]],dye(skin,.93),0,6);
   strip(0,1.553,.127,.024,.004,.005,dye(skin,.54));
   if(i%5===3)strip(0,1.622,.148,.016,.004,.005,ink);
   if(zip)strip(0,1.203,.139,.005,.237,.01,dye(coat,.48));
   else{
     const k=verts.length;
     face([-.076,1.433,.146],[.076,1.433,.146],[.012,1.178,.142],[-.012,1.178,.142],43,sole);
     for(let n=k;n<verts.length;n+=9){verts[n+3]=0;verts[n+4]=shape}
   }
   if(i%3===0){
     ring(0,.011,[[1.392,.144,.135],[1.452,.151,.143],[1.502,.104,.11]],trim);
     strip(.061,1.282,.159,.031,.155,.012,trim)
   }
   if(i%4===3){
     ring(0,-.14,[[.977,.121,.055],[1.021,.161,.094],[1.313,.154,.098],[1.393,.09,.054],[1.4,0,0]],dye(coat,.5));
     strip(0,1.113,-.232,.114,.079,.019,dye(coat,.8));
     strip(0,1.173,-.254,.097,.005,.003,trim)
   }
   if(i%6===2)ring(0,-.092,[[1.703,.056,.063],[1.771,.086,.079],[1.819,.065,.061],[1.841,0,0]],hair);
   if(i%6===1||i%6===3){
     ring(0,.011,[[1.672,.12,.127],[1.73,.12,.13],[1.797,.091,.097],[1.812,0,0]],trim);
     if(i%6===1)ring(0,.128,[[1.678,.102,.095],[1.689,.103,.095],[1.69,0,0]],trim);
     else ring(0,.011,[[1.662,.123,.13],[1.716,.124,.131]],dye(trim,.85))
   }
 }
 face([-.32,.007,-.24],[.32,.007,-.24],[.32,.007,.24],[-.32,.007,.24],45,tire)
}
const citizenModels=Array.from({length:18},(_,i)=>[false,true].map(near=>prefab(()=>pedestrian(i,near))));
