"""Closes the player's hands around the guns, and writes src/assets/grips.json. Run it through tools/grip/run.ts, which hands it the shapes.

A thing becomes a solid of 1 mm cubes with the distance to its skin everywhere. The palm and every joint then move until the
inside of the hand touches it, nothing sinks in more than 1.5 mm, no finger goes through its neighbour, and no joint bends in
a way that joints don't. It starts from the last result, so a changed gun needs a few seconds. What is new starts from a grip
that is like it, or from a palm laid next to it, and takes a few more. The left hand closes around the gun and the right hand
together. Left hands are worked out in a mirrored world.

    python3 tools/grip/solve.py [grip ...]     only those, and a left hand needs its right one first
    python3 tools/grip/solve.py --afresh ...   loosens them first and closes them in steps. For a hand that changed a lot
"""
import json, sys, numpy as np
from scipy import ndimage
from scipy.spatial.transform import Rotation as Ro
R=json.load(open('out/grips/shapes.json')); import os
if os.path.exists('out/grips/more.json'): R['things']|=json.load(open('out/grips/more.json'))
B=json.load(open('src/assets/hand-bones.json'))
BON=np.array(B['bones'],float); TIP=np.array(B['tips'],float)
PAR=[-1,0]+[1 if (i-2)%3==0 else i-1 for i in range(2,17)]
P=np.array(R['p'],float).reshape(-1,3); J=np.array(R['j']).reshape(-1,4); Wt=np.array(R['w'],float).reshape(-1,4); Wt/=Wt.sum(1,keepdims=True)
F=np.array(R['i']).reshape(-1,3)
fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); N=np.zeros_like(P)
for k in range(3): np.add.at(N,F[:,k],fn)
# seams double corners: average normals of equal places
key=np.round(P*1e5).astype(int); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); S=np.zeros((inv.max()+1,3)); np.add.at(S,inv,N); N=S[inv]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
DOM=J[np.arange(len(P)),Wt.argmax(1)]
def eul(x,y,z):
    cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def fk(E,T=np.eye(4),wrist=None):
    """E: 15x3 eulers for bones 2..16. T: palm -> gun. bone 0 by `wrist` 3x3 (palm relative to forearm)."""
    M=np.zeros((17,4,4)); M[1]=T; M[0]=T
    if wrist is not None: M[0]=T.copy(); M[0][:3,:3]=T[:3,:3]@wrist.T
    for i in range(2,17):
        L=np.eye(4); L[:3,:3]=eul(*E[i-2]); L[:3,3]=BON[i]-BON[PAR[i]]; M[i]=M[PAR[i]]@L
    return M
def skin(M,idx):
    p=P[idx]; out=np.zeros_like(p)
    for k in range(4):
        m=M[J[idx,k]]; out+=Wt[idx,k,None]*(np.einsum('nij,nj->ni',m[:,:3,:3],p-BON[J[idx,k]])+m[:,:3,3])
    return out
H=0.001
class Solid:
    def __init__(s,tris,lo,hi):
        s.lo=np.array(lo); n=np.ceil((np.array(hi)-s.lo)/H).astype(int)+1; s.n=n
        ins=np.zeros(n,bool)
        for v,f in tris:
            # rays along x, winding
            c=np.zeros((n[0]+1,n[1],n[2]),np.int16); t=v[f]
            for a,b,d in t:
                e=(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1])
                if abs(e)<1e-14: continue
                y0,y1=min(a[1],b[1],d[1]),max(a[1],b[1],d[1]); z0,z1=min(a[2],b[2],d[2]),max(a[2],b[2],d[2])
                iy=np.arange(max(0,int(np.ceil((y0-s.lo[1])/H-.5003))),min(n[1]-1,int(np.floor((y1-s.lo[1])/H-.5003)))+1); iz=np.arange(max(0,int(np.ceil((z0-s.lo[2])/H-.5003))),min(n[2]-1,int(np.floor((z1-s.lo[2])/H-.5003)))+1)
                if not len(iy) or not len(iz): continue
                Y,Z=np.meshgrid(s.lo[1]+(iy+.5003)*H,s.lo[2]+(iz+.5003)*H,indexing='ij')
                u=((Y-a[1])*(d[2]-a[2])-(Z-a[2])*(d[1]-a[1]))/e; w=((b[1]-a[1])*(Z-a[2])-(b[2]-a[2])*(Y-a[1]))/e
                ok=(u>=0)&(w>=0)&(u+w<=1)
                if not ok.any(): continue
                x=a[0]+u*(b[0]-a[0])+w*(d[0]-a[0]); ix=np.clip(np.round((x-s.lo[0])/H).astype(int),0,n[0])
                IY,IZ=np.meshgrid(iy,iz,indexing='ij'); np.add.at(c,(ix[ok],IY[ok],IZ[ok]),1 if e<0 else -1)
            ins|=np.cumsum(c,0)[:n[0]]!=0
        s.ins=ins; s.done()
    def done(s):
        d=ndimage.distance_transform_edt(~s.ins)-ndimage.distance_transform_edt(s.ins); s.d=ndimage.gaussian_filter((d-np.sign(d)*.5)*H,0.7)
    def __call__(s,p): return ndimage.map_coordinates(s.d,((p-s.lo)/H-.5).T,order=1,mode='nearest')
def gun(names):
    return [(np.array(m['p'],float).reshape(-1,3),np.array(m['i']).reshape(-1,3)) for k in names for m in R['things'][k]]
def put(sol,extra,lo,hi):
    o=Solid(extra,lo,hi); o.ins|=sol.ins; o.done(); return o

from scipy.optimize import least_squares
rng=np.random.default_rng(1)
PALMAR=N[:,1]<-0.45
THUMBPAD=(N@np.array([.9,-.45,0]))>0.35
def sets(n=26):
    o={}
    for b in range(5,17):
        i=np.where((DOM==b)&PALMAR&(np.abs(N[:,0])<.6))[0]; o[b]=rng.choice(i,min(n,len(i)),False)
    for b in (3,4):
        i=np.where((DOM==b)&THUMBPAD)[0]; o[b]=rng.choice(i,min(n,len(i)),False)
    i=np.where((DOM==1)&PALMAR)[0]; o[1]=rng.choice(i,min(120,len(i)),False)
    i=np.where((DOM==2)&(THUMBPAD|PALMAR))[0]; o[2]=rng.choice(i,min(n,len(i)),False)
    return o
SETS=sets(); ALL=np.concatenate([rng.choice(np.where((DOM==0)&(P[:,2]<.035))[0],60,False)]+[rng.choice(np.where(DOM==b)[0],min(90 if b>1 else 260,(DOM==b).sum()),False) for b in range(1,17)])
IDX=np.concatenate([ALL]+[SETS[b] for b in sorted(SETS)]); OFF={}; o=len(ALL)
for b in sorted(SETS): OFF[b]=slice(o,o+len(SETS[b])); o+=len(SETS[b])
WEB=np.array([-0.031,-0.006,-0.060])   # in the fold between thumb and first finger, moves half with bone 2
# dof: 6 palm, thumb 3+1+1, fingers 4x(flex, abd, flex, flex)
def unpackE(x):
    E=np.zeros((15,3)); t=x[6:11]; E[0]=t[:3]; E[1]=(-.3*t[3],-t[3],0); E[2]=(-.3*t[4],-t[4],0)
    for f in range(4):
        a,b,c,d=x[11+4*f:15+4*f]; E[3+3*f]=(-a,b,0); E[4+3*f]=(-c,0,0); E[5+3*f]=(-d,0,0)
    return E
LO=np.array([-1]*3+[-3.2]*3+[-.9,-1.1,-1.1, -.15,-.3]+[-.25,-.3,0,-.05]*4,float)
HI=np.array([1]*3+[3.2]*3+[.5,.5,.6, 1.0,1.3]+[1.6,.3,1.85,1.2]*4,float)
def T_of(x):
    T=np.eye(4); T[:3,:3]=Ro.from_rotvec(x[3:6]).as_matrix(); T[:3,3]=x[:3]; return T
def tips(M): return np.array([(M[b]@np.append(TIP[k]-BON[b],1))[:3] for k,b in enumerate((4,7,10,13,16))])
def at(M,b,local): return (M[b]@np.append(np.asarray(local)-BON[b],1))[:3]
def solve(sol,x0,extra,contact,allow=.0016,verbose=0,n=40,free=None,rest=None,wrest=.0025):
    rest=x0.copy() if rest is None else rest
    free=np.ones(len(x0),bool) if free is None else free
    def full(y): x=x0.copy(); x[free]=y; return x
    def res(y):
        x=full(y); M=fk(unpackE(x),T_of(x)); p=skin(M,IDX); d=sol(p)
        r=[40*np.minimum(0,d+allow)*(1+0*d)]
        for b,w in contact.items():
            dd=d[OFF[b]]; k=max(3,int(len(dd)*.5)); r.append(w*np.sort(np.maximum(0,dd+.0004))[:k])
        r.append(np.atleast_1d(extra(x,M)).ravel())
        r.append(wrest*(x-rest)[6:])
        for f in range(4): r.append([.004*(x[14+4*f]-.62*x[13+4*f])])
        # fingers don't go through each other
        pts=[[at(M,b,BON[b]),at(M,b+1,BON[b+1]),at(M,b+2,BON[b+2]),tips(M)[1+f]] for f,b in enumerate((5,8,11,14))]
        for a,b in ((0,1),(1,2),(2,3)):
            A=np.array(pts[a]); C=np.array(pts[b]); 
            As=np.concatenate([A[:-1]*(1-t)+A[1:]*t for t in (0,.5)]+[A[-1:]]); Cs=np.concatenate([C[:-1]*(1-t)+C[1:]*t for t in (0,.25,.5,.75)]+[C[-1:]])
            m=np.linalg.norm(As[:,None]-Cs[None],axis=2).min(1); r.append(3*np.minimum(0,m-(.0200 if b<3 else .0182)))
        return np.concatenate([np.ravel(q) for q in r])
    s=least_squares(res,x0[free],bounds=(LO[free],HI[free]),x_scale=np.where(np.arange(len(x0))<3,.01,.2)[free],max_nfev=n,diff_step=1e-4)
    x=full(s.x); M=fk(unpackE(x),T_of(x)); d=sol(skin(M,np.arange(len(P))))
    if verbose: print('cost',round(s.cost*1e6,1),'deepest mm',(-d.min()*1000).round(1),'inside >2mm',(d<-.002).sum())
    return x

FILE = 'src/assets/grips.json'
OLD = json.load(open(FILE)); NEW = {}
AFRESH = '--afresh' in sys.argv
ONLY = [a for a in sys.argv[1:] if a != '--afresh']
PALM = np.where((DOM == 1) & PALMAR & (P[:, 2] < -.015))[0]
CREASE = np.where(((DOM == 1) | (DOM == 2) | (DOM == 3)) & (N[:, 2] < -.3) & (P[:, 0] < -.02) & (P[:, 2] > -.085) & (P[:, 2] < -.035))[0]
STAGES = ((.0040, .008, 20), (.0025, .005, 30), (.0016, .004, 30))


def mirrored(s):
    s.ins = s.ins[::-1].copy(); s.lo = np.array([-(s.lo[0] + s.n[0] * H), s.lo[1], s.lo[2]]); s.done()
    return s


def near(s, M, which, share): return np.sort(np.maximum(0, s(skin(M, which))))[:int(len(which) * share)]
def verts(x): return skin(fk(unpackE(x), T_of(x)), np.arange(len(P)))


def seat(sol, x0, extra, loose=.3, allow=.0025):
    """Only the palm moves, until it lies on the thing."""
    idx = np.where((DOM == 1) | (DOM == 2))[0]; pal = np.where((DOM == 1) & PALMAR)[0]; rest = Ro.from_rotvec(x0[3:6])
    def res(y):
        x = x0.copy(); x[:6] = y; M = fk(unpackE(x), T_of(x)); d = sol(skin(M, idx)); c = np.sort(np.maximum(0, sol(skin(M, pal))))[:len(pal) // 3]
        return np.concatenate([30 * np.minimum(0, d + allow), 7.2 * c / np.sqrt(len(c)), np.ravel(extra(x, M)), loose * (Ro.from_rotvec(y[3:6]) * rest.inv()).as_rotvec()])
    x = x0.copy(); x[:6] = least_squares(res, x0[:6], x_scale=[.01] * 3 + [.2] * 3, max_nfev=40, diff_step=1e-4).x
    return x


def close(sol, x, start=(.3, .3, .2), stop=(1.5, 1.8, 1.1), skinin=.001):
    """Each joint bends until something is in the way."""
    x = x.copy()
    for f in range(4):
        bs = [5 + 3 * f, 6 + 3 * f, 7 + 3 * f]; ids = [np.where(DOM == b)[0] for b in bs]; slots = (11 + 4 * f, 13 + 4 * f, 14 + 4 * f)
        x[list(slots)] = start
        for j, (slot, lim) in enumerate(zip(slots, stop)):
            while x[slot] < lim:
                x[slot] += .03; M = fk(unpackE(x), T_of(x))
                if sol(skin(M, ids[j])).min() < -skinin or (j < 2 and sol(skin(M, np.concatenate(ids[j + 1:]))).min() < -.006): x[slot] -= .03; break
    return x


def laid(turn, bone, place, thumb):
    """A hand with its palm turned like this (columns are the hand's own axes) and one knuckle at a place."""
    x = np.zeros(27); x[3:6] = Ro.from_matrix(turn).as_rotvec(); x[6:11] = thumb
    x[:3] = np.array(place) - turn @ BON[bone]
    return x


def work(name, s, extra, contact, start=None):
    """Start is a list of numbers for a grip that isn't there yet, or the name of one that is like it."""
    x = np.array(OLD[name]['solved']) if name in OLD else start() if callable(start) else np.array((NEW.get(start) if start in NEW else OLD[start]['solved']))
    stages = ((.0016, .004, 30),) if name in OLD and not AFRESH else STAGES
    print(name)
    x = np.clip(x, LO + 1e-4, HI - 1e-4); rest = x.copy()
    for allow, wrest, n in stages: x = solve(s, x, extra, contact, allow=allow, verbose=1, n=n, rest=rest, wrest=wrest)
    NEW[name] = x
    return x


def right(s, trigger, top, thumb):
    def extra(x, M):
        tp = tips(M); pad = at(M, 7, TIP[1] + [0, -.005, .008])
        return np.concatenate([2.5 * (pad - trigger), .25 * near(s, M, PALM, .5), .45 * near(s, M, CREASE, .3),
            [1.5 * max(0, at(M, 5, BON[5])[0] - .031), 1.2 * (at(M, 9, BON[9])[1] + top), 1.2 * (tp[0][1] - thumb), max(0, tp[0][0] + .019)],
            .02 * (M[1][:3, 2] - [-.2, -.2, .955])])
    return extra


def left(s, index, thumb, toward, elbow):
    def extra(x, M):
        tp = tips(M)
        return np.concatenate([.25 * near(s, M, PALM, .5), [1.4 * (at(M, 6, BON[6])[1] - index), 1.1 * (tp[0][1] - thumb), .6 * (tp[0][2] - toward), .9 * max(0, tp[0][0] - .024)], .05 * (M[1][:3, 2] - elbow)])
    return extra


def under(s, middle, high, out):
    """The left hand below something long, in the mirrored world: the palm carries it, the fingers come up on the far side, the thumb on the near one."""
    def extra(x, M):
        tp = tips(M)
        return np.concatenate([.35 * near(s, M, PALM, .5), [1.2 * (at(M, 8, BON[8])[2] - middle), 1.0 * (tp[0][1] - high), .9 * max(0, out - tp[0][0]), .5 * (tp[1][1] - high), .5 * (tp[2][1] - high)], .03 * (M[1][:3, 2] - M0[:, 2]), .03 * (M[1][:3, 1] - M0[:, 1])])
    return extra


A = np.radians(38)
M0 = np.array([[-np.sin(A), 0, np.cos(A)], [0, -1, 0], [np.cos(A), 0, np.sin(A)]]) @ Ro.from_euler('z', 14, degrees=True).as_matrix()


def cradle(s, middle, floor, high):
    """Where such a hand starts."""
    def go():
        x = seat(s, laid(M0, 8, (.000, floor - .016, middle), [-.3, .1, 0, .1, .1]), lambda x, M: [2 * (at(M, 8, BON[8])[2] - middle), 1.5 * (at(M, 8, BON[8])[0] + .004)])
        return close(s, x)
    return go


FINGERS = {b: 1.2 for b in range(8, 17)}
R_TOUCH = {2: .6, 3: .6, 4: 1.2, 7: .5} | FINGERS
L_TOUCH = {2: .4, 3: .6, 4: 1.2, 5: 1.2, 6: 1.2, 7: 1.2} | FINGERS
U_TOUCH = {2: .3, 3: .5, 4: 1.2, 5: .8, 6: 1.2, 7: 1.2} | FINGERS


def pair(name, files, lo, hi, grip, help_=None, start='taken'):
    """A gun in the right hand, and then the left one on it."""
    which = name if help_ is None or not ONLY or name in ONLY else None
    if ONLY and name not in ONLY and name + 'Help' not in ONLY: return
    s = Solid(gun(files), lo, hi)
    x = work(name, s, right(s, *grip), R_TOUCH, start) if which else np.array(OLD[name]['solved'])
    if not help_ or (ONLY and name + 'Help' not in ONLY): return
    s = mirrored(put(s, [(verts(x), F)], lo, hi))
    extra, touch, start = help_(s)
    work(name + 'Help', s, extra, touch, start)


SMALL = ((-.08, -.13, -.16), (.08, .09, .13))
pair('pistol', ['pistol', 'pistol-slide', 'pistol-mag'], *SMALL, ([-.002, .0085, -.034], .014, .019), lambda s: (left(s, -.017, .026, -.042, [.03, -.06, 1]), L_TOUCH, None))
pair('taken', ['gun'], (-.09, -.15, -.20), (.09, .11, .14), ([-.002, .0085, -.037], .016, .016), lambda s: (left(s, .004, .030, -.105, [.10, -.12, .98]), L_TOUCH | {4: 1.}, None))
pair('revolver', ['revolver', 'revolver-drum'], (-.08, -.13, -.16), (.08, .11, .13), ([-.002, .0075, -.0385], .014, .030), lambda s: (left(s, -.019, .034, -.030, [.03, -.06, 1]), L_TOUCH, 'pistolHelp'), 'pistol')
pair('dart', ['dart', 'dart-barrel'], (-.08, -.13, -.16), (.08, .11, .13), ([-.002, .0085, -.036], .014, .026), lambda s: (left(s, -.019, .030, -.036, [.03, -.06, 1]), L_TOUCH, 'revolverHelp'), 'pistol')
pair('twins', ['twin'], (-.08, -.13, -.16), (.08, .11, .13), ([-.002, .0085, -.037], .014, .020), None, 'pistol')
LONG = ((-.08, -.13, -.42), (.08, .11, .13))
pair('shotgun', ['shotgun', 'shotgun-pump'], *LONG, ([-.002, .0085, -.037], .016, .018), lambda s: (under(s, -.325, .052, .020), U_TOUCH, cradle(s, -.325, .018, .05)))
pair('carbine', ['carbine', 'carbine-mag'], *LONG, ([-.002, .0085, -.037], .016, .018), lambda s: (under(s, -.215, .078, .022), U_TOUCH, cradle(s, -.215, .045, .07)))
pair('rifle', ['rifle', 'rifle-mag'], *LONG, ([-.002, .0085, -.037], .016, .018), lambda s: (under(s, -.235, .046, .020), U_TOUCH, cradle(s, -.235, .018, .05)))

if not ONLY or 'magazine' in ONLY:
    s = mirrored(Solid(gun(['pistol-mag']), (-.06, -.13, -.06), (.06, .05, .11)))
    work('magazine', s, left(s, -.045, -.050, .034, [.26, -.65, .70]), {3: .5, 4: 1.2, 6: .6, 7: 1.2} | FINGERS)


def moved(name, by):
    def go():
        x = np.array(OLD[name]['solved']); x[:3] += by
        return x
    return go


for name, files, lo, hi, by, index, thumb, toward in (
    ('carbineMag', ['carbine-mag'], (-.06, -.16, -.20), (.06, .07, -.03), (.002, -.030, -.142), -.064, -.060, -.100),
    ('rifleMag', ['rifle-mag'], (-.07, -.10, -.20), (.07, .07, -.02), (.004, .045, -.125), -.012, -.018, -.086),
):
    if ONLY and name not in ONLY: continue
    s = mirrored(Solid(gun(files), lo, hi))
    work(name, s, left(s, index, thumb, toward, [.26, -.65, .70]), {3: .5, 4: 1.2, 6: .6, 7: 1.2} | FINGERS, moved('magazine', by))

if not ONLY or 'bolt' in ONLY:
    # A fist around the knob: the palm to its right, the fingers in front of it, the thumb above.
    s = Solid(gun(['rifle', 'rifle-bolt']), (-.06, -.06, -.15), (.14, .12, .15)); c = np.array([.0512, .0368, .0095])
    turn = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]) @ Ro.from_euler('x', 12, degrees=True).as_matrix()
    def extra(x, M):
        tp = tips(M); mid = at(M, 6, (BON[6] + BON[7]) / 2 + [0, -.008, 0])
        return np.concatenate([2. * (mid - c - [0, -.002, -.011]), 1.2 * (at(M, 4, TIP[0] + [.006, 0, .008]) - c - [-.001, .011, .004]), .02 * (M[1][:3, 2] - turn[:, 2])])
    work('bolt', s, extra, {4: 1., 6: 1.2, 7: 1.2, 9: .6, 10: .6}, lambda: close(s, laid(turn, 5, c + [.022, .004, .020], [-.5, .2, -.1, .3, .3]), (.5, .5, .3)))

if not ONLY or 'loader' in ONLY:
    # Fingertips around a knob, the hand behind it.
    s = mirrored(Solid(gun(['revolver-loader']), (-.05, -.05, -.02), (.05, .05, .09)))
    turn = Ro.from_euler('YXZ', (18, 20, 20), degrees=True).as_matrix()
    def extra(x, M):
        tp = tips(M)
        pad = lambda f: at(M, 4 + 3 * f, TIP[f] + [0, -.006, .009] if f else TIP[0] + [.006, -.002, .009])
        c = [np.r_[np.array([np.cos(q), np.sin(q)]) * .0100, .044] for q in np.radians((205, 75, 15))]
        return np.concatenate([1.6 * (pad(0) - c[0]), 1.4 * (pad(1) - c[1]), 1.4 * (pad(2) - c[2]), .03 * (M[1][:3, 2] - turn[:, 2])])
    def go():
        x = laid(turn, 8, (.012, .050, .118), [-.5, .5, -.1, .4, .4]); x[11:] = [.8, 0, .6, .3, .85, 0, .6, .3, 1.0, 0, .8, .5, 1.1, 0, .9, .6]
        return x
    work('loader', s, extra, {4: 1.2, 7: 1.2, 10: 1.2, 13: .5}, go)

# Several of these may run side by side.
import fcntl
lock = open('out/grips/lock', 'w'); fcntl.flock(lock, fcntl.LOCK_EX)
names = sorted(set(OLD) | set(NEW), key=lambda n: (list(OLD) + list(NEW)).index(n))
if ONLY: OLD = json.load(open(FILE)); names = list(OLD) + [n for n in NEW if n not in OLD]
rows = []
for name in names:
    if name in NEW:
        x = NEW[name]; o = dict(palm=T_of(x).ravel()[:12].round(5).tolist(), bones=unpackE(x).ravel().round(3).tolist(), solved=x.round(5).tolist())
    else: o = OLD[name]
    rows.append(f'  "{name}": ' + json.dumps(o, separators=(',', ':')))
open(FILE, 'w').write('{\n' + ',\n'.join(rows) + '\n}\n')
