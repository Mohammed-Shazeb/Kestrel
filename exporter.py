from surface import *
from PIL import Image,ImageDraw
from io import BytesIO
import struct,json,pathlib

palette=dict(Snow='f4f6ff',Rubber='dddfe7',Onyx='121320',Graphite='363849',Red='ed2035',Crimson='971730',Teal='078f98',Cyan='4feae9',Chrome='abb1bd',
    Knit='bec6d7',Seam='8790a7',Fold='9da6b9',Slate='414f62',Binding='273142',Midnight='12152b',Frost='f1effd',Black='10111b',WebRed='aa1c2d',Berry='bb0056',Violet='61073d',Lens='f4fcff',Ice='cff8ff',Ruby='ec1730',Porcelain='fffaff',
    Wave='ffffff',Lining='ffffff',Membrane='ffffff',Mask='ffffff',Dot='ffffff',Yoke='ffffff',Insignia='ffffff')

@lru_cache(None)
def texture(kind,f):
    n=512
    Y,X=np.mgrid[0:n,0:n]
    rng=np.random.default_rng(50)
    noise=rng.normal(0,1,X.shape)
    grain=2*np.sin(X*pi/2)*np.cos(Y*pi/3)+1.6*np.sin((Y+X)*pi/3)+noise*1.55
    if kind in ('Yoke','Insignia'):
        n=1536
        im=Image.new('RGB',(n,n),'#12152b' if f else '#10111a')
        d=ImageDraw.Draw(im)
        for s in [-1,1]:
            def pt(x,y):
                return (int(n*(.5+x*s*(2 if f else 2.42))),int(n*(y-(1.10 if f else 1.055))*1.94))
            def poly(col,points):d.polygon([pt(x,y) for x,y in points],fill=col)
            if f:
                poly('#f1effd',[(0,1.336),(.101,1.423),(.066,1.468),(.172,1.398),(.19,1.35),(.25,1.35),(.25,1.62),(0,1.62)])
            else:
                for angle in np.linspace(-1.45,1.45,9):
                    d.line([pt(0,1.355),pt(.41*sin(angle),1.355+.41*cos(angle))],fill='#631626',width=5)
                for r in [.062,.10,.146,.181]:
                    d.line([pt(r*sin(t),1.355+r*cos(t)) for t in np.linspace(0,pi/2,50)],fill='#48131e',width=4)
                poly('#cf1730',[(0,1.144),(.09,1.249),(.022,1.208),(0,1.223)])
                poly('#fc3540',[(0,1.158),(.058,1.219),(.004,1.194)])
                for y,t,q in [(1.383,1.401,1.47),(1.367,1.37,1.432),(1.353,1.346,1.268),(1.339,1.321,1.252)]:
                    wide=.071 if y in (1.367,1.353) else .056
                    poly('#ed2035',[(.005,y), (wide,t), (wide+.009,(q+t)*.5), (wide-.015,q),(wide-.003,(q+t)*.5),(wide-.011,t-.008),(.01,y-.011)])
                poly('#ef1e36',[(0,1.408),(.014,1.394),(.01,1.379),(.023,1.354),(.016,1.315),(0,1.287)])
                poly('#ff5960',[(.002,1.304),(.015,1.342),(.011,1.353)])
        im=im.resize((1024,1024),Image.Resampling.LANCZOS)
    elif kind=='Weave':
        pixels=np.clip(244+grain,0,255).astype('uint8')
        im=Image.fromarray(pixels).convert('RGB')
    elif kind=='Fiber':
        u=np.cos(X*pi/2)*np.cos(Y*pi/3)
        v=np.sin(X*pi/2)*np.sin(Y*pi/3)
        im=Image.fromarray(np.stack([128+24*u+noise*6,128+24*v+noise*5,252+noise],2).clip(0,255).astype('uint8'))
    elif kind in ('Wave','Lining'):
        t=4*X/n
        v=4*Y/n
        a=t+.082*np.sin(2*pi*v/4)
        b=v-.24*np.sin(pi*(a%1))+.09*np.sin(a*pi/2)
        line=np.minimum(abs((a+.5)%1-.5),abs((b+.5)%1-.5))
        fg=np.array([58,210,224]) if kind=='Wave' else np.array([48,164,199])
        bg=np.array([184,0,86]) if kind=='Wave' else np.array([143,0,70])
        p=np.where((line<.034)[:,:,None],fg,np.where((line<.05)[:,:,None],bg*.54,bg))
        im=Image.fromarray((p+grain[:,:,None]).clip(0,255).astype('uint8'))
    elif kind=='Membrane':
        t=7*X/n
        v=6*Y/n-.28*np.sin(pi*(t%1))
        line=np.minimum(abs((t+.5)%1-.5),abs((v+.5)%1-.5))
        edge=(X<5)|(X>506)|(Y<6)|(Y>505)
        alpha=np.where(edge,248,np.where(line<.045,238,73))
        c=[86,240,255] if f else [255,83,95]
        p=np.where(((line<.045)|edge)[:,:,None],np.array(c)*.34+167,c)
        im=Image.fromarray(np.dstack([p,alpha]).clip(0,255).astype('uint8'))
    elif kind=='Mask':
        # Cylindrical UV unwrap. Spokes meet on the nose bridge.
        n=2048
        im=Image.new('RGB',(n,n),'#10111b')
        d=ImageDraw.Draw(im)
        for col,w in [('#400d1b',8),('#a11c2d',4)]:
            def stroke(path):
                d.line([(int(n*(.5+x/tau)),int(n*(.515+y/3.02))) for x,y in path],fill=col,width=w,joint='curve')
            for i in range(20):
                a=tau*i/20
                stroke([(0,0),(5*sin(a),5*cos(a))])
            for r in [.18,.36,.6,.88,1.18,1.52,1.90,2.32,2.77,3.3]:
                path=[]
                for a in np.linspace(0,tau,501):
                    k=r*(1-.066*sin(pi*((20*a/tau)%1)))
                    path.append((k*sin(a),k*cos(a)))
                stroke(path)
        im=im.resize((1024,1024),Image.Resampling.LANCZOS)
    elif kind=='Dot':
        p=((X%32-16)**2+(Y%32-16)**2)<72
        im=Image.fromarray(np.where(p[:,:,None],np.array([182,6,98]),np.array([242,218,241])).astype('uint8'))
    buffer=BytesIO()
    im.save(buffer,format='PNG')
    return buffer.getvalue()

def tangents(p,n,uv,tri):
    a,b,c=tri.T
    e1,e2=p[b]-p[a],p[c]-p[a]
    u1,v1=(uv[b]-uv[a]).T
    u2,v2=(uv[c]-uv[a]).T
    det=u1*v2-u2*v1
    inv=np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1e-11)
    t=(e1*v2[:,None]-e2*v1[:,None])*inv[:,None]
    b=(e2*u1[:,None]-e1*u2[:,None])*inv[:,None]
    T,B=np.zeros_like(p),np.zeros_like(p)
    for j in tri.T:
        np.add.at(T,j,t)
        np.add.at(B,j,b)
    T-=n*(T*n).sum(axis=1)[:,None]
    bad=np.linalg.norm(T,axis=1)<1e-8
    T[bad]=np.cross(n[bad],np.eye(3)[np.argmin(abs(n[bad]),axis=1)])
    T/=np.linalg.norm(T,axis=1)[:,None]
    return np.column_stack([T,np.where((np.cross(n,T)*B).sum(axis=1)<0,-1.,1.)])

def save(path,meshes,clips,f):
    scale=.948 if f else 1.
    doc=dict(asset=dict(version='2.0',generator='Kestrel / Atelier'),scene=0,scenes=[dict(nodes=[0])],
        nodes=[],skins=[],meshes=[],animations=[],materials=[],textures=[],images=[],accessors=[],bufferViews=[],buffers=[])
    data=bytearray()
    def add(k,obj):
        doc[k].append(obj)
        return len(doc[k])-1
    def buffer(blob):
        data.extend(bytes(-len(data)%4))
        i=add('bufferViews',dict(buffer=0,byteOffset=len(data),byteLength=len(blob)))
        data.extend(blob)
        return i
    def acc(x,kind=5126,bounds=False):
        a=np.array(x,dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[kind])
        a=a.reshape(len(a),-1)
        at=dict(bufferView=buffer(a.tobytes()),componentType=kind,count=len(a),type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[a.shape[1]])
        if bounds:at.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        return add('accessors',at)
    @lru_cache(None)
    def tex(name):
        i=add('images',dict(name=name,mimeType='image/png',bufferView=buffer(texture(name,f))))
        return dict(index=add('textures',dict(source=i)))
    @lru_cache(None)
    def mat(name):
        rgb=[(int(palette[name][i:i+2],16)/255)**2.2 for i in (0,2,4)]
        fabric=name not in ('Chrome','Lens','Ice','Rubber','Membrane','Ruby','Porcelain')
        pbr=dict(baseColorFactor=rgb+[1],roughnessFactor={'Chrome':.26,'Lens':.18,'Ice':.24,'Ruby':.36,'Rubber':.62,'Porcelain':.24}.get(name,.81),metallicFactor={'Chrome':.8,'Lens':.12,'Ruby':.24}.get(name,0.))
        material=dict(name=name,pbrMetallicRoughness=pbr,doubleSided=True)
        if name in ('Lining','Wave','Membrane','Dot','Mask','Yoke','Insignia'):pbr['baseColorTexture']=tex(name)
        elif fabric:pbr['baseColorTexture']=tex('Weave')
        if fabric:material['normalTexture']=dict(**tex('Fiber'),scale=.24 if name not in ('Knit','Slate') else .46)
        if name=='Membrane':
            material.update(alphaMode='BLEND',emissiveTexture=tex(name),emissiveFactor=[.36,.36,.36])
        if name=='Lens':material['emissiveFactor']=[.18,.2,.21]
        return add('materials',material)
    ids={};bind=[]
    for k,p in bones.items():
        parent=parents[k]
        node=dict(name=k,translation=((p-bones.get(parent,0))*scale).tolist())
        ids[k]=add('nodes',node)
        if parent:doc['nodes'][ids[parent]].setdefault('children',[]).append(ids[k])
        m=np.eye(4)
        m[:3,3]=-p*scale
        bind.append(m.T)
    add('skins',dict(joints=list(ids.values()),inverseBindMatrices=acc(bind),skeleton=0,name='Kestrel'))
    wings=[]
    for mesh in meshes:
        primitives=[]
        for name,parts in mesh.parts.items():
            tri=[];count=0;idx=[];w=[]
            for p,n,uv,skin,faces,fold in parts:
                tri.append(faces+count)
                count+=len(p)
                for wt in skin:
                    items=sorted(((v,ids[k]) for k,v in wt.items() if v>1e-8),reverse=True)[:4]
                    items+=[(0,0)]*(4-len(items))
                    idx.append([j for v,j in items])
                    w.append([v for v,j in items])
            def cat(i):return np.concatenate([part[i] for part in parts])
            w=np.array(w)
            p=cat(0)*scale
            base=cat(5)*scale if fold is not None else p
            attr=dict(POSITION=acc(base,bounds=True),NORMAL=acc(cat(1)),TEXCOORD_0=acc(cat(2)),JOINTS_0=acc(idx,5121),WEIGHTS_0=acc(w/w.sum(1)[:,None]))
            tri=np.concatenate(tri)
            pr=dict(attributes=attr,indices=acc(tri.ravel(),5123 if count<65536 else 5125),material=mat(name))
            if 'normalTexture' in doc['materials'][mat(name)]:
                attr['TANGENT']=acc(tangents(p,cat(1),cat(2),tri))
            for j in attr.values():doc['bufferViews'][doc['accessors'][j]['bufferView']]['target']=34962
            doc['bufferViews'][doc['accessors'][pr['indices']]['bufferView']]['target']=34963
            if fold is not None:
                target=acc(p-base,bounds=True)
                doc['bufferViews'][doc['accessors'][target]['bufferView']]['target']=34962
                pr['targets']=[dict(POSITION=target)]
            primitives.append(pr)
        obj=dict(name=mesh.name,primitives=primitives)
        if 'targets' in primitives[0]:
            wings.append(len(doc['nodes']))
            obj.update(weights=[0.0],extras=dict(targetNames=['Deploy']))
        doc['scenes'][0]['nodes'].append(add('nodes',dict(name=mesh.name,mesh=add('meshes',obj),skin=0)))
    for clip,samples in clips.items():
        times,rot,hips,deploy=zip(*samples)
        anim=dict(name=clip,samplers=[],channels=[])
        t=acc(times,bounds=True)
        def channel(j,path,vals):
            anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=j,path=path)))
            a=np.asarray(vals)
            if np.allclose(a,a[0],atol=1e-6):
                inp=acc([0,times[-1]],bounds=True);a=a[[0,-1]]
            else:inp=t
            anim['samplers'].append(dict(input=inp,output=acc(a),interpolation='LINEAR'))
        for key,i in ids.items():
            values=np.array([r.get(key,(0,0,0,1)) for r in rot],float)
            values/=np.linalg.norm(values,axis=1)[:,None]
            for j in range(1,len(values)):
                if values[j]@values[j-1]<0:values[j]*=-1
            channel(i,'rotation',values)
        channel(ids['Hips'],'translation',(np.array(hips)+bones['Hips'])*scale)
        for j in wings:channel(j,'weights',deploy)
        add('animations',anim)
    data.extend(bytes(-len(data)%4))
    doc['buffers']=[dict(byteLength=len(data))]
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    pathlib.Path(path).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(data),len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data)
    print(path,len(data),sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']),'triangles')

