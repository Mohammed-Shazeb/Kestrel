// Slots 0–8 are original posters. The strips below them use live marquee text.
let wallMap,showMap;
function streetTexture(src){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d',{alpha:false});
 if(src===wallArt)g.drawImage(src,0,0,2048,2048);
 else {
   for(let i=0;i<9;i++){
     const size=src.width/3;
     g.drawImage(src,i%3*size+2,floor(i/3)*size+2,size-4,size-4,i%4*512,floor(i/4)*512,512,512)
   }
   function title(id,bg,fg,caption,aspect,style='900',font='Arial'){
     g.save();g.translate(id%4*512,floor(id/4)*512);g.fillStyle=bg;g.fillRect(0,0,512,512);
     g.textAlign='center';g.textBaseline='middle';g.scale(1,aspect);
     g.font=style+' '+Math.round(384/aspect)+'px '+font;g.fillStyle=fg;
     g.fillText(caption,256,265/aspect,484);
     g.restore()
   }
   title(9,'#0a1020','#ffdf85','T I M E S   S Q U A R E',6);
   title(10,'#0b123c','#f8fbff','NYC   ◆   BROADWAY    •    7 AVE   ◆   SHOWS TONIGHT    •    ',21,'bold');
   title(11,'#e00d21','#ffffff','tkts',2.6,'bold');
   title(12,'#081227','#fbfcff','ONE TIMES SQUARE',5.8);
   title(13,'#082b1b','#ffffff','Broadway',4,'bold');
   title(14,'#eb183e','#fff5dd','NEW YORK',4,'900');
   title(15,'#091629','#fae9ac','B R O A D W A Y',5,'bold','Georgia');
 }
 const texture=tex(sheet);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 return texture
}
