from surface import *

def body(m,f):
    # The sleeve and torso share a shaped elliptical armhole
    profile=np.array([(1.118,.143,.095,-.004),(1.164,.133,.09,-.008),(1.213,.132,.092,-.009),(1.274,.144,.103,-.006),
        (1.325,.154,.108,-.004),(1.375,.166,.118,.002),(1.414,.17,.127,.004),(1.454,.174,.112,.001),
        (1.50,.179,.096,-.004),(1.548,.176,.082,-.008),(1.586,.172,.064,-.01)]) if f else np.array([
        ( .925,.219,.168,-.006),(.951,.214,.163,-.006),(.981,.208,.159,-.006),(.992,.209,.155,-.007),
        (1.017,.205,.151,-.006),(1.048,.197,.146,-.008),(1.096,.182,.136,-.008),(1.16,.171,.128,-.008),
        (1.225,.176,.13,-.008),(1.30,.187,.14,-.005),(1.36,.193,.149,-.003),(1.414,.193,.15,-.003),
        (1.466,.192,.133,-.007),(1.52,.191,.115,-.009),(1.586,.181,.085,-.012)])
    if not f:undersuit(m)
    section=PchipInterpolator(profile[:,0],profile[:,1:])
    boundary=np.linspace(-pi/2,pi/2,15)
    low=1.414
    ys=list(curve(profile[profile[:,0]<low].tolist()+[list(profile[profile[:,0]==low][0])],3)[:-1,0])
    ys+=[1.50+.086*sin(a) for a in boundary]
    for s,k in sides:
        def topwt(x,y,z):
            if y<1.075 and not f:
                return blend(leg(x,y+.001,z),spine(x,y,z),max(ease(1.035,1.075,y),1-ease(0,.045,abs(x))))
            return blend(spine(x,y,z),arm(x,y,z),ease(1.36,1.467,y))
        halves=[]
        for sign in [1,-1]:
            rows=[]
            for y in ys:
                w,d,z0=section(y)
                gap=sqrt(max(0,1-((y-1.50)/.086)**2)) if y>=low else 0
                gap*=.083 if f else .095
                start=0 if f or sign<0 else .49+.084*cos((y-1.4)*8)-.028*ease(1.46,1.586,y)
                row=[]
                for a in np.linspace(start,pi/2,21):
                    x=w*sin(a)
                    z=z0+sign*(d*cos(a)+gap*(1-cos(a))**2)
                    if f:
                        z+=.024*exp(-((x-.077)/.06)**2-((y-1.394)/.055)**2)*cos(a)**.4*max(0,sign)
                    else:
                        fold=(.004*sin(a*11+13*y)+.0025*sin(a*19+30*y)+.004*sin(6*a-6*y))*ease(0,.08,a)
                        fold+=.006*sin(62*y+sin(a*4)*2)*exp(-((y-1.085)/.125)**2)
                        fold*=1-ease(1.33,1.5,y)
                        z+=sign*fold*cos(a)
                        x+=fold*sin(a)
                    neckline=(.011+.01*ease(.079,.18,x))*ease(1.456,1.586,y)
                    row.append((s*x,y-neckline-(0 if f else .006*cos(a*3)*ease(1.08,.94,y)),z))
                rows.append(row)
            rows=np.array(rows)
            halves.append(rows)
            rev=s*sign<0
            if f:
                m.grid('Yoke',rows,topwt,rev,uv=lambda i,j,x,y,z:(.5+x*2,(y-1.10)*1.94))
            else:
                m.grid('Knit',rows[6:],topwt,rev)
                m.grid('Red',rows[:7],topwt,rev)
                m.tube('Fold',rows[6],.0018,topwt)
                if sign>0:
                    tape=rows[:,0,:]
                    inset=tape+[-s*.005,0,-.002]
                    m.grid('Binding',[tape,inset,inset+[0,0,-.007]],topwt,flip=s<0)
                    m.tube('Crimson',tape,.0027,topwt)
                    m.tube('Chrome',inset,.0013,topwt,5)
                    m.tube('Seam',rows[:,1],.001,topwt)
                    for j in range(2,len(tape)-10,1):
                        pt=tape[j]
                        m.tube('Chrome',[pt+[-s*.005,0,.0002],pt+[-s*.002,0,.001]],.00135,topwt,4)
                    path=[rows[8+j,5+int(j*.55)]+[s*.003,0,.003] for j in range(15)]
                    path=curve(path[::2],2)
                    m.tube('Crimson',path,.009,topwt,8)
                    m.tube('Red',path+[s*.003,0,.002],.0065,topwt,8)
                    m.tube('Binding',path+[s*.005,0,.005],.004,topwt,6)
                    if s>0:
                        top=tape[3]+[0,0,.008]
                        m.tube('Chrome',[top,top+[.003,-.022,.004]],.005,topwt,6)
                else:
                    m.tube('Fold',rows[:,0],.0015,topwt)
        front,back=halves
        # Shoulder bridge descends into the neckline
        a,b=front[-1],back[-1]
        if not f:b=b[6:]
        cap=[]
        for u in np.linspace(0,1,9):
            p=mix(a,np.array([np.interp(np.linspace(0,1,len(a)),np.linspace(0,1,len(b)),q) for q in b.T]).T,u)
            p[:,1]+=np.linspace(.01,0,len(a))*sin(pi*u)
            cap.append(p)
        m.grid('Frost' if f else 'Knit',cap,topwt,s<0)
        ring=np.concatenate([front[-15:,-1],back[-2:-16:-1,-1]])
        ring[-1]=ring[0]
        sleeve(m,s,k,f,ring,topwt)

def undersuit(m):
    m.section('Insignia',[(1.065,.151,.102,-.001,0),(1.126,.148,.102,0,0),(1.194,.142,.101,-.003,0),
        (1.256,.148,.108,-.003,0),(1.33,.155,.12,0,0),(1.395,.157,.131,0,0),
        (1.433,.155,.127,-.002,0),(1.48,.143,.106,-.002,0),(1.515,.12,.085,-.003,0),(1.548,.067,.057,.004,0)],spine,56,3)
    p=m.parts['Insignia'][-1]
    for pt,uv in zip(p[0],p[2]):
        x,y,z=pt
        uv[:]=(.5+x*2.42,(y-1.055)*1.94 if z>0 else .008)
def sleeve(m,s,k,f,ring,topwt):
    # cylindrical sleeve with the ring origin at the armpit
    sections=[(.222,.081,.081,1.506),(.252,.078,.079,1.51),(.283,.069,.071,1.514),
        (.329,.057,.061,1.517),(.385,.054,.057,1.519),(.426,.048,.051,1.522),
        (.47,.042,.044,1.522),(.506,.04,.041,1.52),(.535,.042,.043,1.52),(.568,.044,.045,1.521),
        (.617,.041,.042,1.522),(.69,.031,.034,1.52),(.742,.025,.029,1.52),(.77,.024,.027,1.52)] if f else [
        (.225,.087,.095,1.505),(.256,.088,.087,1.507),(.308,.082,.081,1.511),
        (.36,.077,.078,1.515),(.406,.077,.075,1.514),(.445,.075,.077,1.515),
        (.47,.079,.081,1.516),(.482,.068,.07,1.517),(.5,.076,.076,1.512),
        (.52,.07,.07,1.515),(.544,.078,.078,1.514),(.565,.072,.074,1.515),
        (.59,.074,.074,1.514),(.619,.069,.069,1.514),(.644,.071,.069,1.515),
        (.666,.061,.062,1.518),(.689,.065,.063,1.516),(.707,.059,.061,1.517),
        (.716,.045,.045,1.52),(.72,.043,.044,1.52),(.749,.039,.041,1.52),(.752,.029,.033,1.52)]
    angles=np.linspace(-pi/2,pi*1.5,len(ring))
    rows=[ring]
    wt=[[topwt(*p) for p in ring]]
    for x,h,d,y in curve(sections,2):
        row=[]
        for a in angles:
            fr=ease(.29,.5,x)*(1-ease(.693,.72,x)) if not f else 0
            dr=fr*(.004*sin(110*x+4*a)+.003*cos(63*x-5*a)+.003*cos(6*a+14*x))
            dx=fr*(.005*cos(2*a+38*x)+.011*sin(a+19*x))
            row.append((s*(x+dx),y+(h+dr)*sin(a)-.006*max(0,sin(a))*(1-ease(.232,.34,x)),-.005*(1-ease(.21,.39,x))+(d+dr)*cos(a)))
        rows.append(row)
        wt.append([arm(*p) for p in row])
    rows=np.array(rows)
    if f:
        cut=11
        m.grid('Frost',rows[:cut+1],wt[:cut+1],s>0)
        m.grid('Wave',rows[cut:],wt[cut:],s>0,uv=lambda i,j,x,y,z:(j/14,(abs(x)-.42)*6.9))
        m.tube('Berry',rows[cut],.0017,arm)
        m.tube('Teal',rows[-3],.0028,arm)
        m.tube('Cyan',rows[-2],.0018,arm)
    else:
        m.grid('Knit',rows[:-6],wt[:-6],s>0)
        m.grid('Red',rows[-7:],wt[-7:],s>0)
        m.tube('Crimson',rows[-6],.0028,arm)
        m.tube('Crimson',rows[-3],.0017,arm)
        m.tube('Seam',rows[1],.0016,arm)
        m.tube('Fold',rows[1:-6,17],.0011,arm)
    hand(m,f,s,k)

def hand(m,f,s,k):
    skin='Frost' if f else 'Onyx'
    handbone='Hand'+k
    wrist=[(.735,.021,.024,0),(.758,.022,.025,0),(.78,.024,.031,.002),
        (.806,.025,.043,.004),(.832,.022,.044,.003),(.85,.018,.039,.003),(.86,.01,.028,.003),(.862,.003,.01,.004)]
    rows=[]
    for x,h,d,z in curve(wrist,2):
        rows.append([(s*x,1.52+h*sin(a),z+d*cos(a)) for a in np.linspace(0,tau,21)])
    m.grid(skin,rows,arm,s>0)
    if not f:
        m.tube('Red',rows[3],.002,arm)
        for i in [3,5,7]:m.tube('WebRed',np.array(rows)[3:-4,i],.00085,arm,5)
    for num,(digit,length,r) in enumerate(zip(['Index','Middle','Ring','Pinky','Thumb'],[.085,.095,.086,.071,.082],[.0103,.0106,.0098,.0086,.0124])):
        names=[digit+str(i)+k for i in range(1,4)]
        a,b,c=[bones[n] for n in names]
        tip=a+unit(c-a)*length
        if num==4:tip=c+np.array([s*.022,-.002,.009])
        path=[];sw=[];rad=[]
        for t,q in [(-.19,1.16),(-.05,1.075),(0,1.045),(.12,1),(.34,.89),(.43,.96),(.5,.9),(.62,.828),(.72,.843),(.8,.79),(.92,.74),(.97,.57),(1,.07)]:
            p=mix(a,tip,t)
            p[1]-=.004*t*t
            if num==4:
                p[1]-=.006*sin(t*pi)
                # Root the thenar pad inside the palm, taper into the first phalanx.
                if t<.2:
                    x,y,z,q={-.19:(.776,1.516,.012,.38),-.05:(.783,1.512,.024,1.03),
                             0:(.791,1.508,.031,1.27),.12:(.801,1.504,.039,1.22)}[t]
                    p=np.array([s*x,y,z])
            path.append(p);rad.append(q*r)
            j=ease(-.175,.18,t)
            w=weights(t,handbone,names[0],j)
            w=blend(w,{names[1]:1},ease(.3,.56,t))
            sw.append(blend(w,{names[2]:1},ease(.61,.86,t)))
        rings=pipe(path,rad,10)
        sw=[[w]*11 for w in sw]
        m.grid(skin,rings[:10],sw[:10])
        m.grid('Snow' if f else 'Graphite',rings[9:],sw[9:])
        if not f:m.tube('Crimson',rings[5],.00072,names[1],4)

