from surface import *
def lower(m,f):
    for s,k in sides:
        # Tibia ridge, gastrocnemius mass, knee cap and quad silhouette
        sections=[(.068,.029,.038,.006,.094),(.103,.033,.040,0,.094),(.143,.032,.039,-.002,.094),
            (.183,.033,.041,-.005,.094),(.245,.04,.049,-.009,.095),
            (.336,.053,.065,-.016,.099),(.397,.06,.071,-.018,.10),
            (.438,.059,.064,-.013,.10),(.495,.049,.052,-.003,.096),
            (.531,.052,.058,.006,.094),(.555,.053,.059,.008,.094),(.581,.052,.06,.005,.095),
            (.627,.064,.07,.003,.098),(.681,.074,.081,.006,.101),
            (.775,.086,.096,.005,.102),(.817,.09,.104,-.002,.099)]
        if not f:sections=sections[:14]+[(.748,.079,.086,.003,.098),(.777,.078,.085,.003,.098)]
        def legform(x,y,z,a):
            return (x*s,y,z+.005*exp(-((y-.545)/.024)**2)*max(0,cos(a))**6)
        forhalf=[]
        for y,rx,rz,oz,ox in curve(sections,3):
            forhalf.append([legform(ox+rx*sin(a),y,oz+rz*cos(a),a) for a in np.linspace(0,tau,33)])
        m.grid('Midnight' if f else 'Black',forhalf,leg,flip=s<0)
        if f:
            start=np.array(forhalf[-1])
            crotch=.906
        else:
            shorts=[]
            for y,rx,rz in curve([(.667,.105,.117),(.675,.111,.118),(.69,.11,.117),(.728,.106,.116),(.772,.105,.114),(.805,.102,.112),(.855,.098,.112)],2):
                def pt(a):
                    fold=(.0025*sin(6*a+7*y)+.002*cos(9*a-12*y)+.0025*sin(3*a))*(1+.55*cos(10*y))
                    return (s*(.107+(rx+fold)*sin(a)*(.88 if sin(a)<0 else 1)),y+.006*cos(3*a+.4)+.004*sin(5*a+y),-.003+(rz+fold)*cos(a))
                shorts.append([pt(a) for a in np.linspace(0,tau,33)])
            shorts=np.array(shorts)
            inside=shorts[0].copy()
            inside[:,0]=s*.107+(inside[:,0]-s*.107)*.91
            inside[:,2]*=.925
            inside[:,1]+=.017
            m.grid('Binding',[inside,shorts[0],shorts[1]],leg,s<0)
            m.grid('Slate',shorts[1:],leg,s<0)
            m.tube('Binding',shorts[2],.0018,leg)
            start=shorts[-1]
            crotch=.906
        saddle=np.concatenate([np.array([(s*(.192 if f else .198)*sin(a),crotch,-.008+.116*cos(a)) for a in np.linspace(0,pi,25)]),
            np.array([(0,crotch-.022*sin(a),-.008-.116*cos(a)) for a in np.linspace(pi/8,pi,8)])])
        # Ring index 0 starts at front center, faces +X then back
        start=np.array(forhalf[-1] if f else shorts[-1])[np.arange(-4,29)%32]
        rows=[]
        for t in np.linspace(0,1,7):
            p=mix(start,saddle,t)
            p[:,2]+=(.003 if f else .001)*np.sin(np.linspace(-pi/4,7*pi/4,33)+pi/2)*sin(pi*t)
            rows.append(p)
        def pelvis(x,y,z):
            return blend(leg(x,y,z),{'Hips':1},ease(.856,.884,y)*(1-ease(.0,.05,abs(x))))
        m.grid('Midnight' if f else 'Slate',rows,pelvis,s<0)
        fit=[(.906,.192,.116,-.008),(.964,.193,.132,-.011),(1.015,.182,.124,-.008),(1.075,.158,.104,-.006),(1.118,.143,.095,-.004)] if f else [
            (.906,.198,.116,-.008),(.967,.192,.133,-.009),(1.018,.176,.125,-.003),(1.064,.161,.109,-.002),(1.094,.155,.105,0)]
        hip=[]
        for y,rx,rz,oz in curve(fit,3):
            hip.append([(s*rx*sin(a),y,oz+rz*cos(a)-.009*sin(a*2)**2*exp(-((y-.976)/.061)**2)*max(0,-cos(a))) for a in np.linspace(0,pi,25)])
        m.grid('Midnight' if f else 'Slate',hip,pelvis,s<0)
        if not f:
            m.tube('Binding',list(shorts[:,8])+[r[12] for r in rows[1:]]+[r[12] for r in hip[1:]],.0023,pelvis)
            seam=[r[0] for r in hip]
            m.tube('Binding',seam,.0016,pelvis)
            m.tube('Binding',[r[24] for r in hip],.0016,pelvis)
            m.tube('Binding',[r[0] for r in rows],.0017,pelvis)
        else:
            # bonded side piping
            path=[row[7] for row in forhalf[25:]]+[row[11] for row in rows[1:]]+[row[11] for row in hip[1:]]
            m.tube('Graphite',path,.00115,pelvis)
    if not f:
        m.section('Binding',[(1.054,.166,.114,0,0),(1.059,.168,.115,0,0),(1.093,.161,.111,0,0),(1.096,.158,.11,0,0)],spine)
        m.section('Rubber',[(1.06,.168,.116,0,0),(1.087,.164,.114,0,0)],spine,48)
        m.section('Chrome',[(1.052,.033,.006,.115,0),(1.056,.038,.008,.115,0),(1.089,.038,.008,.113,0),(1.094,.033,.006,.113,0)],spine,12)
        for s,_ in sides:
            m.tube('Binding',[(.073*s,1.049,.106),(.072*s,1.091,.103)],.009,spine,8)

