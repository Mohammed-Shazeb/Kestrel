"""Panelled court shoes and lightweight ribbon trainers, built in local mm."""
import numpy as np


# One half last, from the tip around the instep to the centre of the heel.
_X = [0,22,39,50,56,57,52,48,49,48,42,27,0]
_Z = [201,199,192,175,149,107,63,31,-4,-31,-55,-74,-82]


def _base_height(z):
    # Toe rocker, medial arch and heel bevel.
    return (.0047*np.maximum(z-148, 0)**2 + .009*np.minimum(z+63, 0)**2
            + 5.2*np.exp(-((z-33)/29)**2))


def _last(short):
    x,z = np.array(_X),np.array(_Z)
    rings = []
    def ring(x, y, z):
        half = np.column_stack((x, y, z))
        rings.append(np.vstack((half, half[-2:0:-1]*[-1,1,1])))
    ring(x*.95, 20+_base_height(z)*.80, (z-45)*.979+45)
    ring([0,22,39,49,54,54,49,46,47,46,41,26,0],
         [46,46,44,40,36,34,35,36,35,35,36,37,38],
         [197,195,188,172,148,107,63,31,-4,-31,-55,-72,-79])
    ring([0,22,38,47,52,53,48,46,47,47,41,26,0],
         [58,57,53,49,46,45,47,48,47,47,48,49,49],
         [185,183,177,163,139,103,61,29,-4,-31,-54,-71,-78])
    ring([0,24,38,46,50,51,47,45,46,46,41,26,0],
         [66,65,61,57,55,54,57,58,57,57,58,59,59],
         [161,160,155,144,127,96,57,27,-4,-31,-54,-70,-77])
    ring([0,25,38,44,47,48,46,44,45,45,40,25,0],
         [73,71,68,64,63,63,66,67,67,67,68,69,69],
         [130,129,125,117,103,81,49,23,-5,-31,-53,-69,-76])
    ring([0,25,37,43,45,46,45,44,44,44,39,25,0],
         [89,86,81,77,75,74,76,77,77,77,78,79,80],
         [98,97,93,85,75,59,39,17,-6,-30,-52,-68,-75])
    if short:
        ring([0,24,36,42,45,45,44,43,43,43,38,24,0],
             [106,103,99,94,90,88,87,87,87,88,91,94,96],
             [69,68,64,57,46,34,22,9,-9,-29,-51,-66,-73])
        ring([0,20,33,40,44,45,44,44,44,43,37,23,0],
             [117,115,111,107,103,100,99,98,98,99,103,109,111],
             [54,52,47,40,31,21,11,0,-14,-30,-51,-65,-71])
    else:
        ring([0,25,37,44,46,46,46,45,45,45,39,25,0],
             [111,108,103,98,95,93,93,93,94,94,95,96,96],
             [75,74,70,62,53,41,28,12,-8,-29,-51,-67,-74])
        ring([0,25,37,44,46,47,47,47,47,46,40,25,0],
             [134,131,126,120,115,111,110,110,111,112,113,114,115],
             [63,62,58,50,41,30,19,6,-10,-29,-51,-66,-73])
        ring([0,25,37,45,48,49,49,49,49,48,41,25,0],
             [153,151,148,144,138,134,132,132,133,134,135,136,137],
             [59,58,53,45,36,26,14,2,-12,-30,-52,-67,-74])
        ring([0,25,37,45,49,50,50,50,50,49,41,25,0],
             [168,167,166,164,161,158,156,155,155,156,157,158,159],
             [57,56,51,44,34,24,13,0,-14,-31,-53,-68,-75])
    edge = rings[-1]
    for scale, dy in ((.91,4),(.77,0),(.73,-16)):
        rings.append(edge*[scale,1,scale]+[0,dy,0])
    return np.array(rings)


def _basis(t):
    i = np.floor(t).astype(int)
    f = t-i
    return (i[...,None] + [-1,0,1,2],
            np.stack((-.5*f*(1-f)**2,1+f*f*(1.5*f-2.5),
                      .5*f+f*f*(2-1.5*f),-.5*f*f*(1-f)), axis=-1))


def _eval(table, u, v):
    """Bicubic loft with periodic perimeter. V measures courses from the sole."""
    i, b = _basis(u)
    j, c = _basis(v)
    a = table[j[..., :,None].clip(0,len(table)-1), (i % 24)[...,None,:]]
    return np.einsum('...j,...i,...jic->...c', c,b,a)


def shoes(mesh, female):
    table = _last(female)
    rim = len(table)-4
    for sign, side in ((1,'.L'),(-1,'.R')):
        # Use a shared field for the upper, laces, welt and sole. Let the
        # collar roll with the shin instead of shearing across the calf.
        def weights(x,y,z,side=side):
            t = min(1.,max(0.,(z-.092)/.074))
            t = float(t*t*(3-2*t))
            a = min(1.,max(0.,(y-.025)/.167))
            a = float(.735*a*a*(3-2*a) * min(1.,max(0.,(.13-z)/.060)) * (1-t))
            return {'Foot'+side:1-t-a, 'Toe'+side:t, 'Shin'+side:a}

        def surface(u,v,h=0):
            u,v=np.asarray(u),np.asarray(v)
            p = _eval(table,u,v)
            if np.any(h):
                du = _eval(table,u+.002,v)-_eval(table,u-.002,v)
                dv = _eval(table,u,v+.002)-_eval(table,u,v-.002)
                n = np.cross(du,dv)
                p = p + n*(np.asarray(h)/np.linalg.norm(n,axis=-1))[...,None]
            return p

        def world(p):
            p = np.array(p, dtype=float)
            # Reduce the inside waist and give the toe a little medial bias.
            x,y,z = p[...,0], p[...,1], p[...,2]
            x -= 3*np.exp(-((z-161)/43)**2) + np.minimum(x,0)/10*np.exp(-((z-34)/36)**2)
            if female:
                p *= [.914,.957,.94]
            return (p*[sign,1,1]+[94*sign,0,0])*.001

        def patch(mat, p, flip=False):
            mesh.grid(mat, world(p), weights, flip=(sign < 0)^flip)

        def panel(mat,u,v,h,flip=False):
            # Fold the four cut edges back into the last. For a side detail
            # this avoids a visible slit between the two layers in profile.
            shell=surface(u,v,h)
            inner=surface(u,v,-.7)
            patch(mat,shell,flip)
            patch(mat,[inner[0],shell[0]],flip)
            patch(mat,[shell[-1],inner[-1]],flip)
            patch(mat,[shell[:,0],inner[:,0]],flip)
            patch(mat,[inner[:,-1],shell[:,-1]],flip)

        def cord(mat,p,r,n=5):
            mesh.tube(mat, world(p), r*.001, weights, n=n)

        # The outsole, welt and collar share boundaries across material changes.
        U = np.arange(-11.75,12,.5)
        U = np.r_[U, U[0]]
        plan = _eval(table,U,0)
        def sole(scale,y):
            p = plan.copy()
            p[:,0] *= scale
            p[:,2] = 45 + (p[:,2]-45)*(1+.66*(scale-1))
            p[:,1] = .85 + y + _base_height(p[:,2])*(1-.014*y)
            return p
        under = sole(.995,0)
        patch('Graphite' if female else 'Crimson',
              [under, sole(1.046,2.4), sole(1.054,5), sole(1.047,7)])
        patch('Teal' if female else 'Rubber',
              [sole(1.047,7), sole(1.055,8.4),sole(1.05,11),sole(1.043,12),
               sole(1.048,13),sole(1.037,21),sole(1.023,23),sole(.985,24)])
        patch('Onyx' if female else 'Red',
              [sole(.985,24),sole(.955,24.4),sole(.943,22)])

        # Bridge the two sides across the bottom. Separate rubber tread pads.
        left,right = under[:24][::-1], under[24:48]
        patch('Onyx' if female else 'Crimson', [left,right])
        for i in [2,3,4,5,6,7,8,9,10,16,17,18,19,20,21]:
            a,b = left[i:i+2],right[i:i+2]
            tread = np.stack([a*.87+b*.13, a*.44+b*.56, a*.13+b*.87])
            tread[1,:,2] -= 2.4
            tread[:,1] = tread[:,0]*.22+tread[:,1]*.78
            tread[:,:,1] -= .85
            tmat = 'Graphite' if female else 'Red'
            patch(tmat,tread)
            patch(tmat,[tread[:,0],tread[:,0]+[0,1.9,0]])
            patch(tmat,[tread[:,1]+[0,1.9,0],tread[:,1]])

        # Upper and padded collar, with a rolled edge returning inside.
        u = np.linspace(-12,12,73)[None,:]
        v = np.linspace(0,rim,2*rim+1)[:,None]
        patch('Onyx' if female else 'Red', surface(u,v))
        patch('Teal' if female else 'Crimson',
              surface(u, (rim + np.array([0,.5,1,1.5,2,3]))[:,None]))
        throat = surface(u,rim+3)[0]
        patch('Onyx',[throat,throat*[.64,1,.65]-[0,12,0],
                      throat*[.12,1,.12]-[0,18,0]])

        # Vamp and perforated toe box inside the wrap-around toe guard.
        u = np.linspace(-3.75,3.75,21)[None,:]
        start = 2.24 + .12*u**2
        end = 4.28 + .04*u**2
        v = start + (end-start)*np.linspace(0,1,7)[:,None]
        panel('Graphite' if female else 'Snow',u,v,1.3)
        cord('Teal' if female else 'Crimson', surface(u,start,1.2)[0],.78)
        ring = np.linspace(0,np.pi*2,9)
        for row in range(2):
            for col in range(-2+row,3):
                uc = .526*(col-.5*row)
                vc = 2.92 + .39*row + .12*uc*uc
                r = np.array([.04,1.])[:,None]
                patch('Onyx' if female else 'Graphite', surface(
                    uc+.051*r*np.cos(ring), vc+.048*r*np.sin(ring),1.88),True)

        # Tongue is cut wider above the last eyelet.
        v = np.linspace(3.72,rim,17)[:,None]
        u = np.linspace(-1.32,1.32,11)[None,:]*(1+.125*np.maximum(v-rim+1,0))
        tongue = surface(u,v,3.1)
        tip = tongue[-1] + [0,10,0]
        tip[:,1] -= np.linspace(-1,1,11)**4*4
        tmat='Teal' if female else 'Snow'
        panel(tmat,u,v,3.1)
        patch(tmat,[tongue[-1],tip,tip+[0,1,-3],tip-[0,0,7],tongue[-1]-[0,4,9]])
        for i in [0,-1]:
            cord('Cyan' if female else 'Crimson',np.vstack((tongue[:,i],tip[i])),1.4)
            patch(tmat,[[tongue[-1,i],tip[i],tip[i]+[0,1,-3]],
                        [tongue[-1,i]-[0,4,9],tip[i]-[0,1,7],tip[i]-[0,0,7]]],i==0)

        # Centre-back seam and a folded pull loop.
        u = np.linspace(11.59,12.41,5)[None,:]
        v = np.linspace(.44,rim,12)[:,None]
        webbing = 'Teal' if female else 'Crimson'
        panel(webbing,u,v,1.45)
        attach = surface(u,rim-1.1,1.42)[0]
        top = surface(u,rim,1.45)[0]
        loop = np.stack([attach,(attach+top)*.5+[0,2,-5],
                         top+[0,7,-7],top+[0,11,-4],top+[0,11,0],
                         top+[0,9,2],top+[0,0,3]])
        patch(webbing,loop)
        patch(webbing,loop[::-1]+[0,-1,.7])
        patch('Cyan' if female else 'Snow',loop[1:3]+[0,0,-.3])

        # Side quarter. Curved edges are sampled in the same space as the upper.
        for half in (-1,1):
            t = np.linspace(0,1,17)[None,:]
            f = np.linspace(0,1,11)[:,None]
            u = (2.33 + 6.85*t + .85*f + .22*np.sin(t*np.pi))*half
            low = 1.19 + 2.87*(1-t)**3 + .43*t
            high = 4.92 + (rim-6.15)*np.sin(t*np.pi*.76)
            v = low + f*(high-low)
            panel('Teal' if female else 'Snow', u,v,1.6,half<0)
            for i in [0,-1]:
                cord('Cyan' if female else 'Crimson', surface(u[i],v[i],1.68),.75)
            # Applied heel stays, rising from the foxing into the cushion.
            f = np.linspace(0,1,9)[:,None]
            u = (8.25 + f*1.79 + np.linspace(0,1.02,6)[None,:])*half
            v = .65 + (rim-1)*f
            panel('Graphite' if female else 'Crimson', u,v,3.,half<0)
            # Reinforcement beneath the lace holes.
            v = np.linspace(3.99,rim-.34,15)[:,None]
            u = half * np.linspace(1.03,2.14,6)[None,:]
            panel('Onyx' if female else 'Red', u,v,4.3,half<0)
            cord('Teal' if female else 'Crimson',surface(half*2.14,v[:,0],4.27),1.05)

        if female:
            # Two flexible wide crossover ribbons on the dance trainer.
            for d in (-1,1):
                u = np.linspace(-2.18,2.18,17)[None,:]
                v = 5.36 + d*.445*u + np.linspace(-.32,.32,5)[:,None]
                panel('Cyan' if d>0 else 'Teal',u,v,7+1.25*d)
                cord('Graphite', surface(u,v[0],7+1.25*d)[0],.7)
        else:
            # Threaded laces with alternating crossover depths and looped ends.
            V = np.linspace(4.19,8.29,7)
            a = np.linspace(0,2*np.pi,9)
            for d in (-1,1):
                for v in V:
                    cord('Graphite',surface(d*1.33+.18*np.cos(a),
                                             v+.175*np.sin(a),4.98),.88,n=4)
                for i,(v0,v1) in enumerate(zip(V,V[1:])):
                    t = np.linspace(0,1,11)
                    h = 4.6+(4.3+2.25*d*(-1)**i)*np.sin(np.pi*t)**.5
                    cord('Onyx',surface(d*1.33*(1-2*t),v0+(v1-v0)*t,h),2.0,n=6)
                eye = surface(d*1.33,V[-1],5.2)
                knot = surface(0,V[-1]-.15,10.2)
                t = np.linspace(0,1,21)
                loop = np.stack((d*(43*np.sin(np.pi*t)+4),
                                 20*np.sin(np.pi*t)+10*np.sin(2*np.pi*t),
                                 6*np.sin(np.pi*t)-2*np.sin(2*np.pi*t)),axis=-1)
                tail = knot + [d*24,-26,15]
                cord('Onyx',np.vstack((eye,knot+loop,knot+[d*20,-10,6],tail)),1.83,n=6)
                cord('Chrome',[tail,tail+[d*1,-7,4]],1.84,n=6)
            cord('Onyx', [knot+[-5,0,0],knot+[0,0,1],knot+[5,0,0]],3.,n=7)
