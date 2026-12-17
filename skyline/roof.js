const kit=w>6&&d>6&&roof;
  const airUnits=kit?Math.min(1+Math.floor(seed*3),Math.floor((d*1.1-1.4)/3.4)+1):0;
  const ax=x-w*.23,az=z+d*.22;
  const stack=kit&&h>105;
  const deco=stack&&w>9&&d>9&&Math.abs(x)>72&&base<6&&style===2;
  const pad=kit&&!stack&&w>12&&d>12&&seed>.847;
  const solar=kit&&!stack&&w>10&&d>10&&seed<.39;
  if(roof){
   body(x,h+.035,z,2*w,.08,2*d,5);
   if(stack){
     const height=deco?7.4:4.1;
     body(ax,h+height*.5,az,4.6,height,4.2,8);
     if(deco){
       body(ax,h+8.9,az,3.6,3.1,3.2,11);
       body(ax,h+11.8,az,2.48,2.74,2.32,4);
       body(ax,h+13.76,az,1.45,1.42,1.35,11);
     }
     const foot=deco?14.46:4.1,tip=foot+(deco?11:5.94);
     body(ax,h+(tip+foot)*.5,az,.16,tip-foot,.16,2);
     body(ax,h+tip,az,.23,.38,.23,6);
     if(!pass){
       rooftop(ax,az,2.37,2.18,h+height,h);
       if(deco)rooftop(ax,az,1.8,1.6,h+foot,h+height);
       rooftop(ax,az,.12,.12,h+tip+.2,h+foot)
     }
   }
   if(pad)body(x-w*.39,h+.095,z,12.4,.026,12.4,10);
   if(!pass)for(let i=0;i<airUnits;i++)
     rooftop(x+w*.41,z-d*.45+i*3.4,1.94,1.3,h+1.14,h)
  }
