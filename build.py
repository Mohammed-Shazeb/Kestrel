from surface import *
import exporter,mask,upper,lower,footwear,motion

def wing(m,f):
    for s,k in sides:
        rows=[];skin=[];fold=[]
        base=.105 if f else .14
        for v in np.linspace(0,1,17):
            row=[];wt=[];hidden=[]
            for u in np.linspace(0,1,43):
                # Each column retracts to one point with identical skin weights
                # on both rails. The folded mesh has zero area at every pose.
                x=s*mix(base,.694,u)
                start=np.array([x,1.515,-.009])
                point=np.array([x,mix(1.082,1.513,u)+.016*abs(sin(pi*u*7))+.043*sin(pi*u),-.012])
                p=mix(start,point,v)
                p[2]-=.018*sin(pi*u)*sin(pi*v)
                row.append(p)
                hidden.append(start)
                wt.append(arm(*start))
            rows.append(row)
            skin.append(wt)
            fold.append(hidden)
        m.grid('Membrane',rows,skin,flip=s>0,fold=fold,uv=lambda i,j,x,y,z:(.002+.996*j/42,.002+.996*i/16))

def build(f,clips):
    meshes=[]
    for name,fn in [('Mask and hood',mask.portrait),('Jacket' if not f else 'Bodysuit',upper.body),('Legs',lower.lower),('Shoes',footwear.shoes),('Wings',wing)]:
        m=Mesh(name)
        fn(m,f)
        if fn in (upper.body,lower.lower):m.smooth_joins(['Yoke','Frost','Wave','Slate','Midnight','Knit','Black'])
        meshes.append(m)
    exporter.save(('Female' if f else 'Male')+'-Spider-Hero.glb',meshes,clips,f)

if __name__=='__main__':
    clips=motion.clips(bones)
    for f in [False,True]:build(f,clips)

