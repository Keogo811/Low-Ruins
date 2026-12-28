"""Des morceaux de vrai corps humain : tête, bras, tronc, jambes."""
import pickle, os
import numpy as np, trimesh
from base import poser
from terre import A, rot
X,Y,Z=[1,0,0],[0,1,0],[0,0,1]
def g(o,a,k): return [f'{o}_L',a,k]
def d(o,a,k): return [f'{o}_R',a,k]
bas=[g('upperarm01',Z,-.78),d('upperarm01',Z,.78)]
def humain(pose=(),cle=None):
    c=f'/tmp/h_{cle}.pkl'
    if cle and os.path.exists(c): return pickle.load(open(c,'rb'))
    m=poser({'h':('statue',list(pose))})['h']; F=m['F'][m['K']==0]; t=trimesh.Trimesh(m['V'],F,process=False); t.merge_vertices(digits_vertex=5); C=sorted(t.split(only_watertight=False),key=lambda c:-len(c.faces)); C=[c for c in C if len(c.faces)>150]; t=trimesh.util.concatenate(C); r=(np.array(t.vertices,float),np.array(t.faces,np.int32),m['B'])
    if cle: pickle.dump(r,open(c,'wb'))
    return r
def garder(V,F,f):
    """Les faces dont tous les sommets répondent à f."""
    m=f(V); F=F[m[F].all(1)]; u,k=np.unique(F,return_inverse=True); return V[u],k.reshape(-1,3).astype(np.int32)
def avant_bras(E,W,paume,cote='R',grosseur=1.,main=1.2):
    """Un avant-bras et sa main, du coude E au poignet W ; `paume` : vers où elle se tourne. Rend (V,F,coupes)."""
    V,F,B=humain([],'apose'); E0,W0=B[f'lowerarm01_{cote}'],B[f'wrist_{cote}']; a=W0-E0; L0=np.linalg.norm(a); a/=L0; n=B[f'finger2-1_{cote}']-B[f'finger5-1_{cote}']; n=np.cross(n,a); n-=a*(n@a); n/=np.linalg.norm(n)
    E,W=np.array(E,float),np.array(W,float); a1=W-E; L1=np.linalg.norm(a1); a1/=L1; n1=np.array(paume,float); n1=n1-a1*(n1@a1); n1/=np.linalg.norm(n1); R=np.stack([a1,n1,np.cross(a1,n1)],1)@np.stack([a,n,np.cross(a,n)],1).T
    p=V-E0; t=p@a; q=p-t[:,None]*a; k=grosseur*(1+(main/grosseur-1)*np.clip((t/L0-.75)/.3,0,1)); u=np.where(t<L0,t/L0*L1,L1+(t-L0)*main); return E+u[:,None]*a1+(q@R.T)*k[:,None],F,dict(coupes=[(E-a1*.02,a1)],tuyau=(E,W+a1*.30*main,.105*max(1,main)))
def jambe(E,W,avant,cote='R',grosseur=1.,pied=1.1):
    """Un tibia et son pied, du genou E à la cheville W ; `avant` : vers où pointe le pied."""
    V,F,B=humain([],'apose'); E0,W0=B[f'lowerleg01_{cote}'],B[f'foot_{cote}']; a=W0-E0; L0=np.linalg.norm(a); a/=L0; n=A(0,0,1); n=n-a*(n@a); n/=np.linalg.norm(n)
    E,W=np.array(E,float),np.array(W,float); a1=W-E; L1=np.linalg.norm(a1); a1/=L1; n1=np.array(avant,float); n1=n1-a1*(n1@a1); n1/=np.linalg.norm(n1); R=np.stack([a1,n1,np.cross(a1,n1)],1)@np.stack([a,n,np.cross(a,n)],1).T
    p=V-E0; t=p@a; q=p-t[:,None]*a; k=grosseur*(1+(pied/grosseur-1)*np.clip((t/L0-.8)/.2,0,1)); u=np.where(t<L0,t/L0*L1,L1+(t-L0)*pied); return E+u[:,None]*a1+(q@R.T)*k[:,None],F,dict(coupes=[(E-a1*.03,a1)],tuyau=(E,W+a1*.06,.26))
if __name__=='__main__':
    V,F,B=humain(bas,'bas'); print(len(V),len(F),{k:v.round(2).tolist() for k,v in B.items() if 'finger' not in k and 'toe' not in k}); t=trimesh.Trimesh(V,F,process=False); print([ (len(c.faces),c.bounds.round(2).tolist()) for c in t.split(only_watertight=False)])
