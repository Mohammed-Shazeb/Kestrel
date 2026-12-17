if(kit){
    for(let i=0;i<airUnits;i++){
      const X=x+w*.41,Z=z-d*.45+i*3.4;
      detail(X-.18,h+.117,Z-.21,5.06,.019,3.31,12);
      detail(X,h+.52,Z,3.85,.99,2.56,8);
      detail(X,h+1.062,Z,3.88,.105,2.61,7);
      for(let side of [-1,1]){
        detail(X+side*1.88,h+.59,Z,.14,1.08,2.64,3);
        detail(X+side*.94,h+1.124,Z,1.81,.03,.045,2)
      }
    }
    for(let n=0;n<3;n++)detail(x+.54+n*.19,h+.18,z,.14,.18,d*1.39,n===0?2:3);
    if(stack){
      detail(ax-.38,h+.145,az-.45,6.6,.019,6.61,12);
      const ht=deco?7.4:4.1;
      detail(ax,h+ht,az,4.92,.28,4.53,3);
      for(let q=0;q<4;q++)detail(ax,h+.31+q*ht*.25,az,4.74,.123,4.31,2);
      for(let n of [-1,1])for(let m of [-1,1]){
        detail(ax+n*2.24,h+ht/2,az+m*2.01,.28,ht,.33,deco?4:3);
        if(deco)detail(ax+n*1.7,h+8.87,az+m*1.52,.23,3.44,.24,4)
      }
    }
    if(solar){
      for(let n=-1;n<=1;n++){
        detail(x-w*.48,h+.15,z+n*3.21,6.28,.11,3.12,3);
        detail(x-w*.48,h+.226,z+n*3.21,6.17,.081,3.01,9)
      }
    }
    for(let v of [-1,1]){
      detail(x+w*.45,h+.15,z+v*d*.69,w*.9,.22,.5,3);
      if(!pad&&!solar)detail(x-w*.71,h+.18,z+v*d*.31,.38,.3,d*.62,2);
      detail(x+w*.4,h+.28,z+v*d*.689,.33,.48,.61,2)
    }
  }
