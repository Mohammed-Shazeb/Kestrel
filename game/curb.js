// A few shared prefabs cover the grid. Bake physical bounds in the same
// transform as the draw call, only once when laying out each block.
const corners=new Map();
function furnishBlock(b){
  if(b.axis||b.j>=8&&b.j<=15&&abs(b.i)<4||waterAt(b.x,b.z-27)||waterAt(b.x,b.z+27))return;
  if(abs(b.x-avenueSpine(b.z))<24)return;
  const s=(b.i+b.j)%2===0?1:-1;
  const code=b.j>=16?27+abs(b.i+b.j)%3:b.j>=6?30+abs(b.i)%2:
      b.j>=1?[23,20,21,31,22][b.j-1]:b.i>0?16+abs(b.i)%3:24+abs(b.i)%3;
  const key=code*s;
  if(!corners.has(key))corners.set(key,prefab(()=>{
    const x=s*5.76,z=-24.18;
    cylinder(x,.087,z,.104,5.45,steel,7);
    cylinder(x,.087,z,.213,.46,coal,7,.145);
    const orange=[1.17,.524,.068];
    box(x-s*1.47-1.56,5.16,z-.062,x-s*1.47+1.56,5.27,z+.062,16,steel);
    let u=x-2.89*s;
    box(u-.26,4.04,z-.171,u+.26,5.28,z+.171,16,orange);
    box(u-.202,4.091,z-.19,u+.202,5.222,z+.19,16,ink);
    for(let a of [-1,1]){
       box(u-.113,4.15,z+a*.205-.012,u+.113,4.372,z+a*.205+.012,49,safeMint);
       curbSign(x,z+a*.16,-a*1.186,0,3.29,.614,code);
       curbSign(x,z+a*.16,-a*.726,0,2.805,.412,6);
    }
    for(let j=0;j<3;j++)box(u-.204,4.398+j*.385,z-.345,u+.204,4.44+j*.385,z+.345,16,coal);
    hydrant(-x,10,.094);
    for(let j=0;j<2;j++){
      let r=7+j*.65;
      const color=j?[.75,.084,.057]:[.086,.244,.588];
      box(x-.21,.089,r-.243,x+.21,.47,r+.243,16,coal);
      box(x-.255,.47,r-.286,x+.255,1.194,r+.286,16,color);
      curbSign(x-.264*s,r,0,-s*.244,.891,.233,13+j,1);
      box(x-.265,.55,r-.219,x+.265,.855,r+.219,16,[.394,.429,.44]);
    }
  }));
  b.furniture=corners.get(key);
  const x=b.x+s*5.76,z=b.z-24.18;
  streetProp(x,z,.14,.14,5.54);
  streetProp(x-s*1.47,z,1.57,.072,5.28,5.14);
  streetProp(x-s*2.89,z,.26,.35,5.29,4.04);
  streetProp(x,z,1.19,.16,3.91,2.8);
  streetProp(b.x-s*5.76,b.z+10,.25,.23,1.04);
  streetProp(x,b.z+7.325,.265,.62,1.198)
}
