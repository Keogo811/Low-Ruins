import numpy as np
from corps import *
from terre import *
def liss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def tete(T,R=np.eye(3),c=(0,1.70,.03),o=None,ouvre=.7,k=1.,mat='peau',yeux=True,cou=1.60,fond=.01,larg=1.,creux=1.,dents=True,rng=None):
    """Pose une tête humaine : tournée par R autour de c, amenée en o. La mâchoire s'ouvre de `ouvre` radians."""
    r=rng or np.random.default_rng(5); V,F,B=humain(bas,'bas'); c=np.array(c,float); o=c if o is None else np.array(o,float)
    H=A(0,1.712,.052) # la charnière
    def machoire(p):
        p=np.array(p,float).reshape(-1,3); w=liss(1.6955,1.6895,p[:,1]-(.165-p[:,2])*.13)*liss(.04,.09,p[:,2])*liss(1.585,1.635,p[:,1]+.5*np.maximum(0,p[:,2]-.07)); q=(p-H)@rot(X,ouvre).T+H; return p+(q-p)*w[:,None]
    def m(p): p=np.array(p,float).reshape(-1,3); return ((p-c)*A(larg,1,1)*k)@np.array(R).T+o
    pt=lambda *p:m([p])[0]; pj=lambda *p:m(machoire([p]))[0]; W=m(machoire(V)); R_=np.array(R).T; T.corps(W,F,mat,fond,coupes=[(m([(0,cou,.02)])[0],A(0,1,.35)@R_),(m([(.112,1.7,0)])[0],A(-1,0,0)@R_),(m([(-.112,1.7,0)])[0],A(1,0,0)@R_)])
    # les joues se creusent, les orbites s'enfoncent
    for s in (-1,1):
        T.boule(pt(s*.094,1.700,.095),np.array([.026,.032,.036])*k*creux,mat,.022*k,-1); T.boule(pt(s*.037,1.7655,.158),np.array([.0185,.0135,.017])*k,'chair',.009*k,-1); T.boule(pt(s*.036,1.750,.158),np.array([.017,.010,.010])*k,mat,.012*k,-1)
        if yeux: T.boule(pt(s*.0355,1.765,.1315),.0158*k,'oeil',.0012*k); T.os(pt(s*.0355,1.765,.1462),pt(s*.0355,1.765,.1474),.0031*k,mat='pupille',k=.0006)
    # la gorge
    a,b=pt(0,1.690,.06),pj(0,1.672,.06); T.os(pt(0,1.693,.150),a,.0215*k,.016*k,'gorge',.005*k,-1); T.os(pj(0,1.690,.150),b,.0215*k,.016*k,'gorge',.005*k,-1); mid=(pt(0,1.692,.152)+pj(0,1.691,.152))/2; T.boule(mid,A(.0265,.010+.040*ouvre,.026)*k,'gorge',.006*k,-1); T.os(mid,(a+b)/2,.020*k,.013*k,'gorge',.008*k,-1)
    if dents:
        for j in range(12):
            t=(j-5.5)/5.5; x,z=.0240*np.sin(t*1.4),.114+.039*np.cos(t*1.4); l=(.0095+.003*r.random()+(.004 if abs(abs(j-5.5)-2.5)<.1 else 0)); T.os(pt(x,1.697,z),pt(x*.98,1.697-l,z+.001),.0029*k,.0018*k,'dent',.0010*k); T.os(pt(x,1.7015,z-.001),pt(x,1.698,z-.0005),.0046*k,mat='gencive',k=.003*k)
            T.os(pj(x*.95,1.687,z-.004),pj(x*.93,1.687+l*.9,z-.004),.0027*k,.0017*k,'dent',.0010*k); T.os(pj(x*.95,1.682,z-.005),pj(x*.95,1.6855,z-.0045),.0044*k,mat='gencive',k=.003*k)
        T.os(pj(0,1.682,.10),pj(0,1.690,.143),.0125*k,.0095*k,'gencive',.005*k)
    return pt,pj
MAT={'peau':([.40,.30,.24],.12),'chair':([.20,.022,.018],.75),'gorge':([.045,.006,.006],.8),'dent':([.46,.36,.20],.55),'gencive':([.22,.035,.035],.85),'oeil':([.62,.60,.52],.95),'pupille':([.004,.004,.004],1.),'os':([.52,.42,.27],.35),'sang':([.075,.004,.003],.95),'noir':([.012,.010,.012],.4),'tendon':([.42,.22,.16],.6),'boyau':([.30,.10,.085],.9),'coeur':([.16,.012,.014],.95),'fer':([.05,.040,.034],.3),'bois':([.075,.045,.026],.1)}
def peindre(T,V,noms,portee=.005,vie=1.0,pale=None):
    """Couleur et mouillé, puis la mort : marbrures, veines, bleus."""
    M=dict(MAT); pale and M.update(pale); W=T.matieres(V,noms,portee); C=np.zeros((len(V),4)); C[:,:3]=W@np.array([M[n][0] for n in noms]); C[:,3]=W@np.array([M[n][1] for n in noms]); p=W[:,noms.index('peau')] if 'peau' in noms else np.zeros(len(V))
    a=bruit(V,9)*.6+bruit(V,23)*.4; b=bruit(V+7,(5,3,5)); C[:,:3]*=(1+p*(.55*(a-.5)))[:,None]; ble=p*liss(.55,.75,b)*.55*vie; C[:,:3]=C[:,:3]*(1-ble[:,None])+A(.13,.085,.13)*ble[:,None]; ver=p*liss(.6,.8,bruit(V+31,4))*.35*vie; C[:,:3]=C[:,:3]*(1-ver[:,None])+A(.20,.20,.12)*ver[:,None]
    n=np.abs(bruit(V+3,16)-.5)+.6*np.abs(bruit(V+13,34)-.5); ve=p*liss(.055,.015,n)*.5*vie; C[:,:3]=C[:,:3]*(1-ve[:,None])+A(.10,.07,.13)*ve[:,None]; return C,W
def saigner(C,V,srcs,r=.1,f=1.0,coule=.4):
    """Le sang autour d'une plaie, et ce qui en a coulé."""
    for s in srcs:
        e=V-np.array(s); dist=np.linalg.norm(e*A(1,np.where(True,1,1),1),axis=1); n=bruit(V,(38,9,38))*.6+bruit(V,60)*.4; q=liss(r*(1.0+.7*n),r*.35,dist); bas_=(e[:,1]<0)*liss(coule*(.25+n*1.1),0,-e[:,1])*liss(r*.75,r*.2,np.hypot(e[:,0],e[:,2])*(.75+.6*n)); m=np.clip(np.maximum(q,bas_*.95),0,1)*f; C[:,:3]=C[:,:3]*(1-m[:,None]*.93)+A(.070,.004,.003)*m[:,None]*.93; C[:,3]=np.maximum(C[:,3],m*.92)
    return C
if __name__=='__main__':
    from voir import voir
    T=Terre((-.16,1.5,-.12),(.16,1.92,.22),.0022); V,F,B=humain(bas,'bas'); tete(T,ouvre=.6); T.grain(.0025,(60,60,60)); T.grain(.003,(24,24,24)); V,F=T.tirer(26000); C,W=peindre(T,V,['peau','chair','gorge','dent','gencive','oeil','pupille'],.0022); C=saigner(C,V,[(0,1.66,.13)],.05); voir(V,F,C,[(.25,1.72,.75,30),(-.7,1.72,.75,30),(1.4,1.72,.75,30)],'t.jpg',560,640)
