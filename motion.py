"""Kestrel animation source. Coordinates are metres, Y up, Z forward.

The per-frame output is glTF-ready XYZW local rotations, pelvis displacement
relative to bind and wing extension. No forward root motion is baked. The run
timeline is one stride at 4.2 m/s with two 22-sample stance intervals at 120 Hz.
"""
from math import sin, cos, pi, radians, sqrt
import numpy as np


def X(angle):
    c, s = cos(radians(angle)), sin(radians(angle))
    return np.array(((1., 0., 0.), (0., c, -s), (0., s, c)))


def Y(angle):
    c, s = cos(radians(angle)), sin(radians(angle))
    return np.array(((c, 0., s), (0., 1., 0.), (-s, 0., c)))


def Z(angle):
    c, s = cos(radians(angle)), sin(radians(angle))
    return np.array(((c, -s, 0.), (s, c, 0.), (0., 0., 1.)))


I = np.eye(3)
SIDES = ((1, '.L'), (-1, '.R'))
RUN_SPEED = 4.2
STRIDE = 2 / 3


def quat(m):
    """Convert a proper rotation to a quaternion using its largest component."""
    a, b, c = m[0]
    d, e, f = m[1]
    g, h, i = m[2]
    q = np.array([[1+a-e-i, b+d, c+g, h-f],
                  [b+d, 1-a+e-i, f+h, c-g],
                  [c+g, f+h, 1-a-e+i, d-b],
                  [h-f, c-g, d-b, 1+a+e+i]])
    v = q[q.diagonal().argmax()]
    return v / np.linalg.norm(v)


def unit(v):
    return v / np.linalg.norm(v)


def smooth(x):
    t = min(max(x, 0.), 1.)
    return t*t*(3.-2.*t)


def spline(t, points):
    """Nonuniform cubic Hermite. Tangents are in units per second or cycle."""
    t0, x0, v0 = points[0]
    for t1, x1, v1 in points[1:]:
        if t <= t1:
            h = t1-t0
            u = (t-t0)/h
            return x0+(x1-x0)*smooth(u)+h*u*(1-u)*((1-u)*v0-u*v1)
        t0, x0, v0 = t1, x1, v1
    return x0


def leg_frame(down, right):
    up = -unit(down)
    front = unit(np.cross(right, up))
    return np.column_stack((np.cross(up, front), up, front))


def planted(bones, pose, shift, targets):
    """Two-link anatomical leg IK with independent knee vectors and ball roll.

    Adjust the pelvis first if a character has unusually short legs. The ankle
    stays locked and the knee never crosses into extension past its pole.
    """
    legs = []
    for s, suffix in SIDES:
        names = [k+suffix for k in ('Thigh', 'Shin', 'Foot', 'Toe')]
        a, b, c, _ = [bones[n] for n in names]
        l1, l2 = np.linalg.norm(a-b), np.linalg.norm(b-c)
        ankle, foot, toe, outward = targets[s]
        hip = bones['Hips'] + pose['Hips'] @ (a-bones['Hips'])
        delta = hip+shift-ankle
        reach = sqrt(max(.001, (l1+l2-.003)**2-delta[0]**2-delta[2]**2))
        shift[1] -= max(0, delta[1]-reach)
        legs.append((names, hip, b-a, c-b, l1, l2, ankle, foot, toe, s*outward))
    for names, hip, upper, lower, l1, l2, ankle, foot, toe, outward in legs:
        delta = ankle-hip-shift
        d = np.linalg.norm(delta)
        axis = delta/d
        pole = Y(outward)[:, 2]
        right = unit(np.cross(pole, axis))
        along = (l1*l1-l2*l2+d*d)/(2*d)
        thigh = along*axis + sqrt(max(0., l1*l1-along*along))*np.cross(axis, right)
        femur = leg_frame(thigh, right) @ leg_frame(upper, I[:, 0]).T
        shin = leg_frame(delta-thigh, right) @ leg_frame(lower, I[:, 0]).T
        pose[names[0]] = pose['Hips'].T @ femur
        pose[names[1]] = femur.T @ shin
        pose[names[2]] = shin.T @ foot
        pose[names[3]] = foot.T @ toe


def stance(bones, s, suffix, crouch=0):
    a = bones['Foot'+suffix]
    foot = Y(s*8)
    return np.array([s*.147, a[1], .042*s]), foot, foot, 9+12*crouch


def stride_target(bones, s, suffix, u):
    ankle, toe = bones['Foot'+suffix], bones['Toe'+suffix]
    length = RUN_SPEED*STRIDE
    off = .275
    forward = .279
    rolled = .055
    lift = 48
    yaw = Y(s*3)
    def push(phase):
        angle = lift*((phase-rolled)/(off-rolled))**2 if phase > rolled else 0.
        tip = np.array([s*.055, ankle[1], forward-length*phase]) + yaw @ (toe-ankle)
        foot = yaw @ X(angle)
        return tip-foot @ (toe-ankle), foot, yaw, 3
    if u <= off:
        return push(u)
    # Swing the heel up behind the body, lead with the knee, then pull the
    # foot backwards at belt speed just before touchdown.
    launch = push(off)[0]
    velocity = (launch-push(off-.0001)[0])/.0001
    x = spline(u, [(off, launch[0], velocity[0]), (.55, .102*s, 0),
                   (.77, .082*s, -.16*s), (1., .055*s, 0)])
    y = spline(u, [(off, launch[1], velocity[1]+.65), (.425, .465, 1.55),
                   (.52, .536, 0.), (.69, .414, -1.28), (.85, .211, -.88),
                   (.95, ankle[1]+.031, -.8), (1., ankle[1], 0.)])
    z = spline(u, [(off, launch[2], velocity[2]), (.403, -.553, 0),
                   (.54, -.351, 2.63), (.715, .115, 2.17),
                   (.905, .407, 0.), (1., forward, -length)])
    angle = spline(u, [(off, lift, 2*lift/(off-rolled)), (.421, 89, 0),
                       (.59, 66, -214), (.80, 12, -190), (.925, -6, 0), (1., 0, 0)])
    toe_curl = -lift*(1-smooth((u-off)/.125))
    foot = yaw @ X(angle)
    return np.array([x,y,z]), foot, foot @ X(toe_curl), 3


def fingers(pose, s, suffix, grip, spread):
    for i, finger in enumerate(('Index', 'Middle', 'Ring', 'Pinky')):
        ease = (0., 4., 8., 12.)[i]*(1-grip)
        for j, base in enumerate((69., 85., 54.)):
            curl = grip*base+ease*(.4, 1., .55)[j]
            fan = spread*(-9., -2., 4., 12.)[i] if j == 0 else 0.
            pose[finger+str(j+1)+suffix] = Y(s*fan) @ Z(-s*curl)
    pose['Thumb1'+suffix] = X(8+32*grip) @ Y(s*(3+22*grip-7*spread)) @ Z(-s*grip*14)
    pose['Thumb2'+suffix] = Y(s*(4+22*grip)) @ Z(-s*(6+24*grip))
    pose['Thumb3'+suffix] = Y(s*(6+20*grip)) @ Z(-s*14*grip)


def arm(pose, s, suffix, lift, elevation, reach, roll, bend, carry, wrist,
        grip, spread=0., sweep=0., swivel=0., deviate=0.):
    """Arm angles mirror across X. Reach pitches down-hanging arms forward.
    At 0 elevation arms are horizontal, +90 points up, -90 points down.
    """
    pose['Clavicle'+suffix] = Y(-s*sweep) @ Z(s*lift)
    pose['UpperArm'+suffix] = X(-reach) @ Z(s*elevation) @ X(roll)
    pose['Forearm'+suffix] = Y(-s*bend) @ Z(-s*carry) @ X(swivel)
    pose['Hand'+suffix] = Z(-s*wrist) @ Y(-s*deviate)
    fingers(pose, s, suffix, grip, spread)


def standing(bones, u, land=False):
    pose, targets = {}, {}
    t = 2*pi*u if not land else 0
    # Recovery ends exactly in the opening idle pose, including the hands.
    sink = spring = air = reach = 0
    if land:
        sink = spline(u, [(0, .08, 1.7), (.075, .237, 3.65),
                          (.26, 1, 0), (.49, .608, -2.42),
                          (.84, .043, -.42), (1.1, 0, 0)])
        reach = spline(u, [(0, .15, .9), (.103, .44, 4),
                           (.295, 1, 0), (.61, .22, -1.5),
                           (.88, -.05, 0), (1.1, 0, 0)])
        air = .082*max(0, 1-u/.075)
        spring = max(0, 1-smooth(u/.33))
    sway = sin(t)
    breath = sin(t*2-.36)
    shift = np.array([.012+.016*sway+.018*sink, -.016+.003*breath-.371*sink, -.012-.156*sink])
    pose['Hips'] = Y(-5+2*sway-8*sink) @ X(2+18*sink) @ Z(-1.4*sway+3*sink)
    pose['Spine'] = X(2.2-.55*breath+15*reach) @ Y(4+5*sink) @ Z(.8*sway-6*reach)
    pose['Chest'] = X(1-.72*breath+12*reach) @ Y(6-sway+20*reach) @ Z(-1+1.4*sway-6*reach)
    pose['Neck'] = X(-5+.6*breath-11*sink) @ Y(-4-sway-7*reach)
    pose['Head'] = Y(-6+6*sin(t+.25)-12*reach) @ X(1+.84*breath-6*sink) @ Z(2+1.6*sway)
    for s, suffix in SIDES:
        targets[s] = stance(bones, s, suffix, sink)
        arm(pose, s, suffix,
            lift=-1+.65*breath+.85*s+4*spring,
            elevation=-74+s+1.1*sway+31*spring+(18-12*s)*reach,
            reach=-9-3*s+2*sin(t+.65)+(14+92*s)*reach,
            roll=18+s*4-11*reach,
            bend=19+s*3-1.3*breath+6*spring+3*reach,
            carry=5, wrist=2-12*reach,
            grip=.215+.045*s-.025*breath-.135*reach,
            spread=.225+.08*breath+.68*reach, sweep=3+6*s*reach)
    planted(bones, pose, shift, targets)
    shift[1] += air
    return pose, shift


def run(bones, u):
    t = 2*pi*u
    load = sin(2*t+.08)
    lead = cos(t-.16)
    shift = np.array([.021*cos(t-.94), -.081-.042*load, 0.])
    pose = {'Hips': Y(-8*lead) @ X(7+2*load) @ Z(-3.1*sin(t+.4)),
            'Spine': Y(9*lead) @ X(6+2*sin(t*2-.6)),
            'Chest': Y(12*cos(t-.34)) @ X(3-1.2*load) @ Z(5.4*sin(t+.32)),
            'Neck': X(-10-2*load) @ Y(-8*lead),
            'Head': X(-3.3-1.2*sin(t*2-.6)) @ Y(-6*lead) @ Z(-1.7*sin(t+.2))}
    targets = {}
    for s, suffix in SIDES:
        phase = (u + (0 if s > 0 else .5)) % 1.
        targets[s] = stride_target(bones, s, suffix, phase)
        ahead = -cos(phase*2*pi-.37)
        recoil = sin(phase*2*pi-.37)
        arm(pose, s, suffix,
            lift=1.2+1.8*ahead, elevation=-76-2.5*ahead-2.5*recoil,
            reach=3+46*ahead, roll=6+2*ahead, bend=78+19*ahead-8*recoil,
            carry=4, wrist=3, grip=.54+.045*ahead, spread=.04,
            sweep=2+7*ahead, swivel=-6, deviate=-4)
    planted(bones, pose, shift, targets)
    return pose, shift


def flight(bones, u, name):
    t = 2*pi*u
    w, b, lag = sin(t), cos(t), sin(t-.82)
    glide, dive = name == 'Glide', name == 'Dive'
    swing, fall = name == 'Swing', name == 'Fall'
    if glide:
        pitch, yaw, bank, y = 65+2*w, 2*lag, 5.5*b, .114+.036*w
        arch, turn, roll, look = 7-2*w, 1, 1.4*w, -51-1.2*w
    elif dive:
        pitch, yaw, bank, y = 129+3*lag, 4*b, -7*w, .177+.019*w
        arch, turn, roll, look = -6-1.8*lag, -3, -2*w, -26
    elif swing:
        pitch, yaw, bank, y = -5+21*w, 8+7*b, -5+4*w, .22+.05*b
        arch, turn, roll, look = 1-12*lag, 12+5*b, -8+3*lag, -21-8*w
    elif fall:
        pitch, yaw, bank, y = 19+7*w, -8-4*b, 7*b, .227+.042*lag
        arch, turn, roll, look = 12-4*lag, 18+4*b, 4*lag, -16+4*b
    else:
        pitch, yaw, bank, y = -2+3*w, 3*b, 4*w, .174+.039*w
        arch, turn, roll, look = -6+1.5*lag, -5*b, 3*w, -27+4*b
    pose = {'Hips': Y(yaw) @ X(pitch) @ Z(bank),
            'Spine': Y(turn*.43) @ X(.45*arch) @ Z(.42*roll),
            'Chest': Y(turn*.57) @ X(.55*arch) @ Z(.58*roll),
            'Neck': X(.55*look) @ Y(-.42*(yaw+turn)),
            'Head': X(.45*look) @ Y(-.48*(yaw+turn)+3*b) @ Z(-.44*(roll+bank))}
    for s, suffix in SIDES:
        if glide:
            arm(pose, s, suffix, 1+.6*w*s, -1.5+1.5*lag*s, 0, 1.4*w,
                3.2+.75*s*lag, .5, -6+3*b*s, .085, .7, sweep=-1.5, deviate=-2.5)
            thigh, knee, foot = 4+s*6+4*lag, 14+s*6+3*b, 48+3*lag
            open_leg = 10+1.7*w*s
        elif dive:
            arm(pose, s, suffix, -3, -64+4*w*s, -26+4*s*b, 22+3*lag,
                11+3*s*w, 10, -4, .24, .32, sweep=-6)
            thigh, knee, foot = -6+3*s*b, 8+4*s*w, 54+2*b
            open_leg = 3+1.1*w*s
        elif swing:
            if s < 0:
                arm(pose, s, suffix, 12+2*b, 61+4*w, -13+9*b, -19+4*w,
                    16+7*b, -2, -6, .98, .01, sweep=5, swivel=-22, deviate=5)
                thigh, knee, foot = 1-23*lag, 52-13*w, 26+4*b
                open_leg = 11-4*b
            else:
                arm(pose, s, suffix, -3, -36+16*lag, -35-14*b, 20-6*w,
                    16+5*lag, 6, -10+5*w, .155+.075*lag, .75, sweep=-9)
                thigh, knee, foot = 58-26*lag, 89-18*w, 17+6*lag
                open_leg = 17+3*w
        elif fall:
            arm(pose, s, suffix, 5+3*w*s, 14+18*s+6*lag, -10, 4+5*b*s,
                21+8*w*s, -2, -14+3*b, .08, 1, sweep=-12+5*b)
            thigh, knee, foot = 31-25*s+10*lag, 67-22*s+8*w, 17+5*b
            open_leg = 23+s*4+3*lag
        else:
            arm(pose, s, suffix, 11+2*w*s, 66+2*s*b, -9, -12,
                11+3*s*w, -3, -4, .145+.075*b, .6, sweep=4, swivel=-12)
            thigh, knee, foot = 12+9*s+3*w, 30+9*s+3*lag, 23+5*b
            open_leg = 7+1.2*s*w
        pose['Thigh'+suffix] = Y(s*6) @ Z(s*open_leg) @ X(-thigh)
        pose['Shin'+suffix] = X(knee)
        pose['Foot'+suffix] = X(foot) @ Y(s*4)
        pose['Toe'+suffix] = X(-3+.8*w*s)
    return pose, np.array([.018*lag, y, 0.])


def clips(bones):
    """Return uniform frame lists. Only Land is a non-looping action."""
    out = {}
    for name, duration, count in [('Idle', 4.8, 72), ('Run', STRIDE, 80),
                                  ('Swing', 2.4, 72), ('Fall', 2., 48),
                                  ('Glide', 3.6, 72), ('Land', 1.1, 88),
                                  ('Dive', 2.4, 48), ('Reach', 2.8, 56)]:
        frames, previous = [], {}
        for k in range(count+1):
            u = k/count
            if name in ('Land', 'Idle'):
                pose, shift = standing(bones, u*duration if name == 'Land' else u, name == 'Land')
            elif name == 'Run':
                pose, shift = run(bones, u)
            else:
                pose, shift = flight(bones, u, name)
            qs = {}
            for n, m in pose.items():
                if n in bones:
                    q = quat(m)
                    if n in previous and np.dot(q, previous[n]) < 0:
                        q = -q
                    qs[n] = q
            frames.append((duration*u, qs, shift, float(name == 'Glide')))
            previous = qs
        out[name] = frames
    return out
