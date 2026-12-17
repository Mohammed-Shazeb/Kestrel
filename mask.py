from surface import *

def portrait(m,f):
    # Elliptical cranium, flat chin plane, cheekbones and a small bridge under the fabric
    scale=.975 if f else 1.
    prof=np.array([
    (1.604,.005,.044,.055),(1.61,.033,.006,.090),(1.628,.055,-.022,.108),
    (1.662,.075,-.063,.118),(1.70,.088,-.086,.125),
    (1.742,.091,-.092,.124),(1.78,.091,-.091,.119),
    (1.816,.081,-.082,.106),(1.844,.059,-.060,.082),(1.859,.029,-.031,.047),(1.863,.002,.005,.009)])
    skull=PchipInterpolator(prof[:,0],prof[:,1:])
    def head(a,y,d=0):
        w,b,v=skull(y)
        z=(v+b)*.5
        r=(v-b)*.5
        x=w*sin(a)
        nose=.012*exp(-((y-1.707)/.027)**2-(a/.22)**2)
        cheek=.003*exp(-((y-1.695)/.022)**2-((abs(a)-.64)/.31)**2)
        return ((x+d*sin(a))*scale,y,z+(r+d)*cos(a)+nose+cheek)
    rows=[[head(a,y) for a in np.linspace(-pi,pi,65)] for y in np.linspace(1.604,1.863,47)]
    m.grid('Frost' if f else 'Mask',rows,'Head',uv=lambda i,j,x,y,z:(j/64,(y-1.604)/.259))
    for s,k in sides:
        # lens outlines are drawn directly on the face parameterization
        def bez(A,B,C,D):
            return [(1-t)**3*np.array(A)+3*t*(1-t)**2*np.array(B)+3*t*t*(1-t)*np.array(C)+t**3*np.array(D) for t in np.linspace(0,1,17)[:-1]]
        if f:
            a=(.142,1.722); b=(1.065,1.775); c=(.618,1.703)
            outline=bez(a,(.33,1.771),(.72,1.785),b)+bez(b,(1.105,1.739),(.943,1.699),c)+bez(c,(.454,1.704),(.255,1.717),a)
        else:
            a=(.086,1.714); b=(1.073,1.775); c=(.56,1.685)
            outline=bez(a,(.157,1.747),(.692,1.77),b)+bez(b,(1.11,1.711),(.787,1.681),c)+bez(c,(.332,1.688),(.21,1.704),a)
        outline.append(outline[0])
        center=np.array([.575,1.735 if f else 1.729])
        def band(mat,profile):
            rows=[]
            for size,depth in profile:
                path=[]
                for p in outline:
                    angle,y=center+(p-center)*size
                    path.append(head(s*angle,y,depth))
                rows.append(path)
            m.grid(mat,rows,'Head',flip=s==1,uv=lambda i,j,x,y,z:(x*5,y*5))
        if f:
            band('Berry',[(1.084,.001),(1.035,.0035),(.972,.0048),(.935,.0047)])
            band('Violet',[(.94,.0046),(.895,.005)])
        else:
            band('Crimson',[(1.092,.0007),(1.06,.004)])
            band('Ruby',[(1.06,.004),(1.034,.0053),(.978,.0063)])
            band('Onyx',[(.978,.0063),(.925,.0066),(.87,.005)])
        border=.9 if f else .88
        band('Porcelain' if f else 'Ice',[(border,.005),(border-.037,.0067)])
        band('Lens',[(r,.0067+.006*(1-(r/(border-.037))**2)) for r in np.linspace(border-.037,.001,9)])
    # taper to the underside of the jaw
    def collar(x,y,z):
        return blend(weights(y,'Chest','Neck',ease(1.503,1.58,y)),{'Head':1},ease(1.596,1.68,y))
    neck=m.section('Frost' if f else 'Black',[(1.484,.092,.069,0,0),(1.545,.079,.064,.003,0),(1.579,.056,.054,.007,0),(1.627,.05,.052,.012,0),(1.672,.061,.068,.016,0)],collar,44,6)
    if not f:
        for i in range(-2,3):
            m.tube('WebRed',neck[5:20,22+i*4],.00082,collar,5)
        for idx in [8,12,16]:
            m.tube('WebRed',neck[idx],.00085,collar,5)
    hood(m,f)

def hood(m,f):
    def skin(x,y,z):
        return blend({'Chest':1},weights(y,'Neck','Head',ease(1.554,1.691,y)),ease(1.465,1.586,y))
    # turn the cuff back on itself for an inner and outer surface
    front=[(0,1.478,.129),(.041,1.498,.122),(.104,1.517,.104),(.132,1.548,.089),(.13,1.61,.073),(.116,1.694,.063),(.099,1.762,.073),(.082,1.802,.107),(.047,1.837,.134),(0,1.862,.147)] if f else [
        (0,1.483,.015),(.081,1.466,.112),(.101,1.501,.101),(.104,1.549,.084),(.101,1.633,.066),(.099,1.702,.058),(.096,1.757,.066),(.081,1.803,.085),(.048,1.841,.102),(0,1.857,.107)]
    # for the male hood the edge terminates in separate zip tapes
    middle=[(0,1.477,-.001),(.06,1.491,-.007),(.116,1.518,-.015),(.141,1.556,-.017),(.133,1.612,-.022),(.123,1.699,-.023),(.117,1.769,-.019),(.099,1.836,-.011),(.057,1.878,.006),(0,1.892,.015)]
    if not f:
        middle=[(x*.905,y-.009,z) for x,y,z in middle]
    rear=[(0,1.49,-.092),(.057,1.493,-.09),(.094,1.517,-.088),(.107,1.566,-.086),(.1,1.63,-.097),(.094,1.7,-.103),(.09,1.768,-.1),(.073,1.818,-.092),(.049,1.855,-.08),(0,1.865,-.077)]
    def profile(arr):
        half=curve(arr,4)
        if not f:
            half=half[4:]
            if arr is not front:
                half[:5,0]*=np.linspace(0,1,5)
        return np.concatenate((half,half[-2::-1]*np.array([-1,1,1])))
    loops=[]
    for a,b,c in zip(*map(profile,(front,middle,rear))):
        end=c*np.array([.001,.001,0])+[0,1.692,-.143 if f else -.133]
        controls=[a,a*.76+b*.24+[.004*np.sign(a[0]),.009*ease(1.78,1.9,a[1]),0],b,c,c*.54+end*.46+[0,0,-.011],end]
        q=curve(controls,4)
        for i,p in enumerate(q):
            x,y,z=p
            fold=(1-ease(1.54,1.75,y))*(sin(80*(y+.43*z))+.44*sin(146*(y-.23*z)))*.005
            p[0]+=fold*ease(.01,.095,abs(x))*np.sign(x)
            p[2]+=fold*ease(-.05,-.115,z)
        loops.append(q)
    outer=np.array(loops).transpose(1,0,2)
    inner=outer.copy()
    inner[:,:,0]*=.944
    inner[:,:,1]=1.68+(inner[:,:,1]-1.68)*.97
    inner[:,:,2]+=.005
    inner[0,:,2]-=.007
    if not f:
        for j in (0,-1):
            s=1 if j==0 else -1
            for i in range(8):
                idx=i if s>0 else -1-i
                outer[0,idx]=[s*(.101+.0006*i),1.476+i*.012,.104-i*.0032]
                inner[0,idx]=outer[0,idx]+[-.004*s,0,-.003]
                for h in range(1,6):
                    blendx=ease(0,6,h)
                    for sh in [outer,inner]:
                        offset=sh[0,idx]+[s*.006*h,0,-.013*h]
                        sh[h,idx]=mix(offset,sh[h,idx],blendx)
    else:
        for sh in [outer,inner]:
            sh[0,:,2]-=.012*np.clip((1.57-sh[0,:,1])/.086,0,1)
        for j in range(13):
            for idx in (j,-1-j):
                # Fold the front lip back into the shoulder so it frames the neck
                for sh in [inner,outer]:
                    start=sh[0,idx]
                    mid=sh[7,idx].copy()
                    for h in range(1,7):
                        t=h/7
                        sh[h,idx]=mix(start,mid,t)
                        sh[h,idx,1]+=(.053 if sh is inner else .046)*sin(pi*t)*(1-ease(6,12,j))
    m.grid('Frost' if f else 'Knit',outer,skin)
    m.grid('Lining' if f else 'Crimson',inner,skin,flip=True,uv=lambda i,j,x,y,z:(j*.053,i*.073))
    edge=(outer[0]+inner[0])*.5
    edge[:,2]+=.003
    m.grid('Snow' if f else 'Red',[inner[0],edge,outer[0]],skin)
    m.tube('Snow' if f else 'Red',edge,.0032 if f else .0047,skin,8)
    for j in [len(edge)//2]:
        pts=outer[:,j].copy()
        pts[:,1]+=.0009
        m.tube('Snow' if f else 'Fold',pts,.00125,skin)

