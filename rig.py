import numpy as np

def skeleton():
    bones,parents={},{}
    def joint(name,parent,x,y,z=0):
        bones[name]=np.array([x,y,z],float)
        parents[name]=parent
    joint('Root',None,0,0)
    joint('Hips','Root',0,1)
    joint('Spine','Hips',0,1.13)
    joint('Chest','Spine',0,1.32)
    joint('Neck','Chest',0,1.54)
    joint('Head','Neck',0,1.642,.02)
    for s,k in [(1,'.L'),(-1,'.R')]:
        joint('Clavicle'+k,'Chest',s*.049,1.51)
        joint('UpperArm'+k,'Clavicle'+k,s*.212,1.52)
        joint('Forearm'+k,'UpperArm'+k,s*.51,1.52)
        joint('Hand'+k,'Forearm'+k,s*.76,1.52)
        for digit,z,base,length in zip(('Index','Middle','Ring','Pinky'),(.032,.011,-.011,-.031),(.853,.857,.853,.845),(.085,.095,.086,.071)):
            for j,frac in enumerate((0,.45,.745)):
                joint(digit+str(j+1)+k,'Hand'+k if j==0 else digit+str(j)+k,s*(base+length*frac),1.518,z*(1+.19*frac))
        for j,(x,z) in enumerate(((.79,.032),(.817,.055),(.837,.066))):
            joint('Thumb'+str(j+1)+k,'Hand'+k if j==0 else 'Thumb'+str(j)+k,s*x,1.506,z)
        joint('Thigh'+k,'Hips',s*.094,1)
        joint('Shin'+k,'Thigh'+k,s*.094,.55)
        joint('Foot'+k,'Shin'+k,s*.094,.1)
        joint('Toe'+k,'Foot'+k,s*.094,.045,.13)
    return bones,parents
