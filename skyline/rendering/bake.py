import bpy,os,base64
s=[]
for name in ['city','night','sunset']:
 im=bpy.data.images.load(os.path.join(bpy.utils.system_resource('DATAFILES'),'studiolights','world',name+'.exr'))
 im.scale(512,256)
 p=im.pixels[:]; a=bytearray()
 for i in range(0,len(p),4):
  v=p[i:i+3];m=max(.125,min(32,max(v)));m=int(m*255/32+0.999)
  a.extend([max(0,min(255,round(x*255*255/(32*m)))) for x in v]+[m])
 s.append(base64.b64encode(a).decode())
open('env.txt','w').write(str(s))
