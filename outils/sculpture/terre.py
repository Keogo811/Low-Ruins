"""De la terre à modeler : on ajoute, on creuse, on fond, on peint."""
import os, ctypes, json, struct, zlib
__all__=["np","A","rot","bruit","normales","Terre","tube","nappe","joindre","ecrire","trimesh"]
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
import fast_simplification as fs, trimesh
L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sdf.so')); d=ctypes.c_double; i=ctypes.c_int
P=lambda a:a.ctypes.data_as(ctypes.c_void_p); A=lambda *p:np.array(p,float)
def rot(axe,k): a=np.array(axe,float); a/=np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(k)*K+(1-np.cos(k))*K@K
def bruit(p,f):
    f=np.array([f]*3 if np.isscalar(f) else f,float); p=np.ascontiguousarray(p,float); o=np.zeros(len(p),np.float32); L.bruits(P(p),ctypes.c_long(len(p)),P(f),P(o)); return o
def normales(V,F): return np.array(trimesh.Trimesh(V,F,process=False).vertex_normals,np.float32)
class Terre:
    def __init__(s,lo,hi,h=.005): s.lo=np.array(lo,float); s.h=h; s.n=[int((b-a)/h)+1 for a,b in zip(lo,hi)]; s.D=np.full(s.n,1.,np.float32); s.prims=[]; s.pts=[]
    def _g(s): return P(s.lo),d(s.h),*map(i,s.n)
    def corps(s,V,F,mat,k=.01,op=1,band=.05,coupes=(),tuyau=None):
        """Ajoute un maillage fermé. `coupes` : [(point, direction gardée)]."""
        V=np.ascontiguousarray(V,np.float32); F=np.ascontiguousarray(F,np.int32); S=np.empty(s.n,np.float32); L.maillage(P(V),P(V),P(F),i(len(F)),*s._g(),d(band),P(S)); g=[np.arange(m)*s.h+a for m,a in zip(s.n,s.lo)]; m=np.ones(len(V),bool)
        for p,n in coupes: n=np.array(n,float); n/=np.linalg.norm(n); S=np.maximum(S,-(n[0]*(g[0]-p[0])[:,None,None]+n[1]*(g[1]-p[1])[None,:,None]+n[2]*(g[2]-p[2])[None,None,:]).astype(np.float32)); m&=(V-np.array(p))@n>-.02
        if tuyau: # on ne garde que ce qui longe un segment
            a,b,q=np.array(tuyau[0],float),np.array(tuyau[1],float),tuyau[2]; v=b-a; X=g[0][:,None,None]-a[0]; Y=g[1][None,:,None]-a[1]; Z=g[2][None,None,:]-a[2]; t=np.clip((X*v[0]+Y*v[1]+Z*v[2])/(v@v),0,1); S=np.maximum(S,(np.sqrt((X-t*v[0])**2+(Y-t*v[1])**2+(Z-t*v[2])**2)-q).astype(np.float32)); t=np.clip((V-a)@v/(v@v),0,1); m&=np.linalg.norm(V-a-t[:,None]*v,axis=1)<q
        S=np.ascontiguousarray(S,np.float32); L.fusion(P(s.D),P(S),ctypes.c_long(S.size),ctypes.c_float(k),i(op)); s.pts.append((V[m],mat))
    def lire(s,p): q=tuple(np.clip(np.round((np.array(p)-s.lo)/s.h).astype(int),0,np.array(s.n)-1)); return s.D[q]
    def sur(s,p,dirn,ret=0.,max_=.6):
        """D'un point du dedans, la peau dans cette direction."""
        p=np.array(p,float); v=np.array(dirn,float); v/=np.linalg.norm(v); t=0.
        while t<max_ and s.lire(p+v*t)<0: t+=s.h*.7
        return p+v*(t-ret)
    def vers(s,p,dirn,ret=0.,max_=.6):
        """La peau, en venant du dehors."""
        p=np.array(p,float); v=np.array(dirn,float); v/=np.linalg.norm(v); t=max_
        while t>0 and s.lire(p+v*t)>0: t-=s.h*.7
        return p+v*(t-ret)
    def os(s,a,b,r0,r1=None,mat=None,k=.01,op=1):
        a,b=np.array(a,float),np.array(b,float); r1=r0 if r1 is None else r1; L.capsule(P(s.D),*s._g(),P(a),P(b),d(r0),d(r1),d(k),i(op)); mat and s.prims.append(('c',a,b,r0,r1,mat,op))
    def fil(s,pts,r0,r1=None,mat=None,k=.008,op=1):
        r1=r0 if r1 is None else r1; n=len(pts)-1
        for j in range(n): s.os(pts[j],pts[j+1],r0+(r1-r0)*j/n,r0+(r1-r0)*(j+1)/n,mat,k,op)
    def boule(s,c,r,mat=None,k=.01,op=1,R=None):
        c=np.array(c,float); r=np.array([r]*3 if np.isscalar(r) else r,float); R=np.eye(3) if R is None else np.ascontiguousarray(R,float); L.ellipse(P(s.D),*s._g(),P(c),P(r),P(R),d(k),i(op)); mat and s.prims.append(('e',c,r,R,mat,op))
    def grain(s,amp,f): f=np.array([f]*3 if np.isscalar(f) else f,float); L.bruiter(P(s.D),*s._g(),d(amp),P(f))
    def tirer(s,cible,petits=300):
        """La peau : triangles, allégés."""
        V,F,_,_=marching_cubes(s.D,0,spacing=(s.h,)*3); V=V+s.lo; T=trimesh.Trimesh(V,F,process=False); C=[c for c in T.split(only_watertight=False) if len(c.faces)>petits]; T=trimesh.util.concatenate(C); V,F=fs.simplify(np.array(T.vertices,np.float32),np.array(T.faces,np.int32),target_count=cible,agg=3); F=F[:,::-1] if trimesh.Trimesh(V,F,process=False).volume<0 else F; return np.array(V,float),np.array(F,np.int32)
    def matieres(s,V,noms,portee=.006):
        """De quoi est fait chaque point : part de chaque matière."""
        W=np.zeros((len(V),len(noms)))
        for pts,m in s.pts: e,_=cKDTree(pts).query(V); W[:,noms.index(m)]+=1/(np.maximum(e-.006,0)+portee*.6)**2
        for q in s.prims:
            if q[0]=='c': _,a,b,r0,r1,m,op=q; v=b-a; t=np.clip((V-a)@v/max(v@v,1e-12),0,1); e=np.abs(np.linalg.norm(V-a-t[:,None]*v,axis=1)-(r0+(r1-r0)*t))
            else: _,c,r,R,m,op=q; g=(V-c)@R.T/r; a=np.linalg.norm(g,axis=1); b=np.linalg.norm(g/r,axis=1); e=np.abs(a*(a-1)/np.maximum(b,1e-9))
            W[:,noms.index(m)]+=1/(e+portee*(.35 if op>0 else .3))**2*(e<.05)
        W=W**1.6; return W/np.maximum(W.sum(1,keepdims=True),1e-9)
def tube(p,r,n=5,plat=1.0):
    """Une mèche, un lien : anneaux le long d'une ligne. `r` : rayon par point."""
    p=np.array(p,float); r=np.broadcast_to(r,(len(p),)); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; a=np.cross(t,[.3,.1,.9]); a/=np.linalg.norm(a,axis=1)[:,None]+1e-9; b=np.cross(t,a); w=np.arange(n)*2*np.pi/n
    V=(p[:,None]+(a[:,None]*np.cos(w)[None,:,None]+b[:,None]*np.sin(w)[None,:,None]*plat)*r[:,None,None]).reshape(-1,3); F=[]
    for j in range(len(p)-1):
        for k in range(n): a_,b_=j*n+k,j*n+(k+1)%n; F+=[(a_,b_,a_+n),(b_,b_+n,a_+n)]
    return V,np.array(F,np.int32)
def nappe(f,nu,nv,garde=None):
    """Un tissu : f(u,v) -> point ; `garde` dit si un carreau reste."""
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); V=f(u.ravel(),v.ravel()); F=[]
    for a in range(nu-1):
        for b in range(nv-1):
            if garde is not None and not garde((a+.5)/(nu-1),(b+.5)/(nv-1)): continue
            q=a*nv+b; F+=[(q,q+nv,q+1),(q+1,q+nv,q+nv+1)]
    F=np.array(F,np.int32); u,k=np.unique(F,return_inverse=True); return V[u],k.reshape(-1,3).astype(np.int32)
def joindre(*l):
    """[(V,F,C)] -> un seul maillage peint."""
    V,F,C,k=[],[],[],0
    for v,f,c in l: V.append(v); F.append(f+k); C.append(np.broadcast_to(c,(len(v),4))); k+=len(v)
    return np.concatenate(V),np.concatenate(F),np.concatenate(C)
def ecrire(nom,V,F,C):
    mi,ma=V.min(0),V.max(0); q=np.round((V-mi)/(ma-mi)*65535).astype('<u2').tobytes(); q+=b'\0'*(-len(q)%4); c=np.clip(np.round(np.sqrt(np.clip(C,0,1))*255),0,255).astype(np.uint8).tobytes(); big=len(V)>65535; ix=F.astype('<u4' if big else '<u2').tobytes(); ix+=b'\0'*(-len(ix)%4)
    h=json.dumps({'n':len(V),'f':len(F)*3,'b':int(big),'min':mi.round(5).tolist(),'max':ma.round(5).tolist()}).encode(); h+=b' '*(-len(h)%4); o=struct.pack('<I',len(h))+h+q+c+ix; open(nom,'wb').write(o); print(nom,len(V),'points',len(F),'faces',len(o)//1024,'Ko, compressé',len(zlib.compress(o,9))//1024)
