"""Reduce patch interiors and keep every vertex at material and contour joins."""
from build import *
from scipy.spatial import Delaunay
from pathlib import Path

original=Mesh.grid
def lowgrid(self,mat,rows,weights,flip=False,uv=None,fold=None):
    original(self,mat,rows,weights,flip,uv,fold)
    flat,norm,st,skin,tri,hidden=self.parts[mat][-1]
    h,w=len(rows),len(rows[0])
    if min(w,h)<4 or fold is not None:return
    y,x=np.mgrid[0:h,0:w]
    boundary=(x==0)|(y==0)|(x==w-1)|(y==h-1)
    # Preserve silhouette rings and choose every other interior sample.
    keep=boundary|((x%2==1)&(y%2==1))
    if min(w,h)<=6:keep=boundary|((x%2==0)&(y%2==0))
    pts=np.column_stack([x[keep],y[keep]])
    ids=np.flatnonzero(keep)
    t=Delaunay(pts).simplices
    if flip:t=t[:,::-1]
    p=flat[ids]
    normals=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    t=t[np.linalg.norm(normals,axis=1)>1e-11]
    self.parts[mat][-1]=(p,norm[ids],st[ids],[skin[j] for j in ids],t,None)

if __name__=='__main__':
    import os
    Path('LOD1').mkdir(exist_ok=True)
    os.chdir('LOD1')
    Mesh.grid=lowgrid
    animations=motion.clips(bones)
    for f in [False,True]:build(f,animations)

