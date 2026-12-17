// Material families in the metre grid. High rises remain mixed in with
// older blocks on the avenues and along the two riverfronts.
function canopy(x,y,z,r,col,n=4){
 for(let j=0;j<n;j++){
   const t=j*PI/n+x*1.24,X=cos(t)*r,Z=sin(t)*r;
   face([x-X,y-r,z-Z],[x+X,y-r,z+Z],[x+X,y+r,z+Z],[x-X,y+r,z-Z],42,col)
 }
}
function blockStyle(x,z,rand){
 const u=rand(73),v=rand(32),a=abs(x);
 if(x>riverBank(z,1))return u<.46?92:u<.73?89:0;
 if(x<-riverBank(z,-1)&&z<936){
   if(z< -940)return u<.56?89:u<.84?91:0;
   if(z>272)return u<.66?92:89;
   return u<.71?0:92
 }
 if(z>=936){
   if(z<1490&&x< -530)return u<.78?92:89;
   if(z>1550||x>552)return u<.58?91:u<.86?89:92;
   return u<.29?90:0
 }
 if(z< -1198)return u<.57?89:u<.91?91:90;
 if(z< -505)return a<443&&v<.4?90:u<.46?91:u<.67?89:0;
 if(x>722&&z>75)return u<.57?92:u<.86?89:0;
 if(x< -620&&z>0)return u<.7?89:91;
 if(z>395)return u<.69?90:0;
 return u<.33?90:u<.4?89:0
}
function warehouseFront(x,X,a,b,h,k,c=white){
 const length=k===91?9.7:k===90?15:13.1;
 const W=Math.max(1,Math.round((X-x)/length)),D=Math.max(1,Math.round((b-a)/length));
 const H=Math.max(1,Math.round((h-5.42)/(k===92?15:13.4)));
 const y=5.44;
 for(const [u,v,U,V,m] of [[x,a-.08,X,a-.08,W],[X,b+.08,x,b+.08,W],[x-.08,b,x-.08,a,D],[X+.08,a,X+.08,b,D]]){
   face([u,y,v],[U,y,V],[U,h,V],[u,h,v],k,c,m,H)
 }
}
function districtVolumes(obj){
 const {arch:k,lot:{x,z,w,d}}=obj;
 if(k===91)for(let j=-1;j<=1;j++)streetProp(x+w+1.07,z+j*d*.66,1.09,1.46,1.37);
 if(k===91||k===89)for(let s of [-1,1])streetProp(obj.x+s*24.6,z+12,.19,.19,4.15)
}
function districtShell(obj,rich){
 const {arch:k,lot:{x,z,w,d,h},rand}=obj;
 const tint=.86+.29*rand(35);
 warehouseFront(x-w,x+w,z-d,z+d,h,k,[tint,tint*.99,tint]);
 if(!rich)return;
 const edge=k===90?[.67,.61,.52]:k===91?[.38,.217,.167]:[.28,.226,.215];
 for(let a of [5.39,h-1.05,h-.45]){
   box(x-w-.24,a,z-d-.24,x+w+.24,a+.32,z+d+.24,16,edge,16,stone)
 }
 const n=Math.round(d*2/(k===91?9.7:k===90?15:13.1));
 for(let s of [-1,1])for(let j=0;j<=n;j++){
    const Z=z-d+2*d*j/n,X=x+s*w;
    box(X-.22,.19,Z-.22,X+.22,h,Z+.22,16,edge);
    if(k===90)box(X-.31,h-10,Z-.31,X+.31,h+.5,Z+.31,16,[.73,.62,.48])
 }
}
function districtStreet(obj){
 const {arch:k,lot:{x,z,w,d,h}}=obj;
 if(k===91){
   for(let j=-1;j<=1;j++){
     let Z=z+j*d*.66,X=x+w;
     for(let n=0;n<7;n++)box(X+.1,.14,Z-1.39,X+2.17-.28*n,.32+n*.169,Z+1.39,16,[.376,.224,.157],16,[.55,.4,.31]);
     for(let s of [-1,1]){
       beam([X+.19,2.31,Z+s*1.34],[X+2.18,1.24,Z+s*1.34],.054,coal);
       for(let n=0;n<7;n++)cylinder(X+2.17-.28*n,.32+n*.169,Z+s*1.34,.035,.93,ink,4)
     }
   }
 }
 if(k===91||k===89){
   for(let s of [-1,1]){
     let X=obj.x+s*24.6;
     cylinder(X,.16,z+12,.19,4,wood,6);
     const col=[.14+obj.rand(6)*.14,.33+.12*obj.rand(15),.14];
     canopy(X,4.87,z+12,2.89,col);
     face([X-2,.172,z+10],[X+2,.172,z+10],[X+2,.172,z+14],[X-2,.172,z+14],45,ink)
   }
 }
 if(k===92){
   for(let s of [-1,1]){
     const u=z+s*(d+.4);
     box(x-4,.14,u-.14,x+4,4.93,u+.14,16,[.17,.17,.184]);
     for(let j=0;j<13;j++)box(x-4,.54+j*.31,u-.18,x+4,.59+j*.31,u+.18,16,[.38,.32,.29]);
     box(x-5,4.95,u-.53,x+5,5.19,u+.53,16,steel,16,stone)
   }
 }
}
