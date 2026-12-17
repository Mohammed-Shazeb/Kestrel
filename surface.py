import numpy as np
from math import sin,cos,pi,sqrt,atan2,exp
from collections import defaultdict
from scipy.interpolate import PchipInterpolator
from rig import skeleton
from functools import lru_cache
from itertools import pairwise

tau=2*pi
sides=[(1,'.L'),(-1,'.R')]
bones,parents=skeleton()
def clamp(a):return min(1,max(0,a))
def mix(a,b,t):return a+(b-a)*t
def ease(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def unit(x):return x/max(1e-10,np.linalg.norm(x))
def weights(v,a,b,t):
    return {a:1-t,b:t}
def blend(a,b,t):
    return {k:a.get(k,0)*(1-t)+b.get(k,0)*t for k in set(a)|set(b)}
def spine(x,y,z):
    if y<1.23:return weights(y,'Hips','Spine',ease(1.023,1.227,y))
    return weights(y,'Spine','Chest',ease(1.225,1.40,y))
def arm(x,y,z):
    s='.L' if x>=0 else '.R'
    x=abs(x)
    if x<.35:
        # Shoulder rotation fans out over the axilla and trapezius.
        f=ease(1.435,1.594,y)
        t=ease(.147+f*.002,.222+f*.082,x)
        a=ease(.055,.19,x)
        return blend({'Chest':1-a,'Clavicle'+s:a},{'UpperArm'+s:1},t)
    if x<.64:return weights(x,'UpperArm'+s,'Forearm'+s,ease(.435,.586,x))
    return weights(x,'Forearm'+s,'Hand'+s,ease(.724,.793,x))
def leg(x,y,z):
    s='.L' if x>=0 else '.R'
    if y>.75:
        # lift the outer hip with the femur, keep pelvis centered
        return weights(y,'Hips','Thigh'+s,ease(1.048,.855,y))
    if y>.30:return weights(y,'Shin'+s,'Thigh'+s,ease(.475,.625,y))
    return weights(y,'Foot'+s,'Shin'+s,ease(.075,.158,y))
def curve(profiles,res=2):
    a=np.array(profiles,float)
    p=PchipInterpolator(np.arange(len(a)),a,axis=0)
    return p(np.linspace(0,len(a)-1,(len(a)-1)*res+1))
def pipe(points,r,n=8):
    p=np.asarray(points)
    ts=np.gradient(p,axis=0)
    axis=np.eye(3)[np.argmin(abs(ts[0]))]
    out=[]
    for i,(c,t) in enumerate(zip(p,ts)):
        t=unit(t)
        axis=unit(axis-np.dot(axis,t)*t)
        cross=np.cross(t,axis)
        rad=r if np.isscalar(r) else r[i]
        out.append([c+rad*(axis*cos(a)+cross*sin(a)) for a in np.linspace(0,tau,n+1)])
    return np.array(out)
def distance(p,axis):
    return np.r_[0,np.mean(np.linalg.norm(np.diff(p,axis=axis),axis=2),axis=1-axis).cumsum()]

class Mesh:
    def __init__(self,name):
        self.name=name
        self.parts=defaultdict(list)
    def grid(self,mat,rows,weights,flip=False,uv=None,fold=None):
        p=np.array(rows,dtype=float)
        h,w,_=p.shape
        u,v=distance(p,1),distance(p,0)
        if uv is None:uv=np.stack(np.meshgrid(u*3,v*3),axis=2)
        elif callable(uv):uv=np.array([[uv(i,j,*pt) for j,pt in enumerate(row)] for i,row in enumerate(p)])
        a=np.arange(h*w).reshape(h,w)[:-1,:-1].ravel()
        tri=np.vstack([np.stack([a,a+1,a+w+1],1),np.stack([a,a+w+1,a+w],1)])
        if flip:tri=tri[:,::-1]
        flat=p.reshape(-1,3)
        cross=np.cross(flat[tri[:,1]]-flat[tri[:,0]],flat[tri[:,2]]-flat[tri[:,0]])
        good=np.linalg.norm(cross,axis=1)>1e-11
        tri,cross=tri[good],cross[good]
        norm=np.zeros_like(flat)
        for i in range(3):np.add.at(norm,tri[:,i],cross)
        norm=norm.reshape(p.shape)
        if np.allclose(p[:,0],p[:,-1],atol=1e-6):
            norm[:,0]=norm[:,-1]=norm[:,0]+norm[:,-1]
        if np.allclose(p[0],p[-1],atol=1e-6):
            norm[0]=norm[-1]=norm[0]+norm[-1]
        for i in [0,-1]:
            if np.max(abs(p[i]-p[i,0]))<1e-6:norm[i]=norm[i].sum(0)
        norm=norm.reshape(-1,3)
        d=np.linalg.norm(norm,axis=1)
        norm[d<1e-13]=[0,1,0]
        norm/=np.linalg.norm(norm,axis=1)[:,None]
        if isinstance(weights,str):skin=[{weights:1}]*len(flat)
        elif callable(weights):skin=[weights(*pt) for pt in flat]
        else:skin=[s for row in weights for s in row]
        self.parts[mat].append((flat,norm,np.array(uv).reshape(-1,2),skin,tri,None if fold is None else np.array(fold).reshape(-1,3)))
    def tube(self,mat,points,radius,weights,n=6):
        self.grid(mat,pipe(points,radius,n),weights)
    def smooth_joins(self,include):
        group=defaultdict(list)
        for mat,parts in self.parts.items():
            if mat not in include:continue
            for p,n,*_ in parts:
                for pt,normal in zip(np.rint(p*100000).astype(int),n):
                    group[tuple(pt)].append(normal)
        for normals in group.values():
            if len(normals)<2:continue
            mean=unit(np.sum(normals,axis=0))
            if min(mean@n for n in normals)>.32:
                for n in normals:n[:]=mean
    def section(self,mat,profiles,skin,n=32,res=2,fn=None):
        # rows y, rx, rz, centerZ, centerX
        rows=[]
        for y,rx,rz,z,x in curve(profiles,res):
            rows.append([fn(x+rx*sin(a),y,z+rz*cos(a),a) if fn else (x+rx*sin(a),y,z+rz*cos(a)) for a in np.linspace(-pi,pi,n+1)])
        self.grid(mat,rows,skin)
        return np.array(rows)

