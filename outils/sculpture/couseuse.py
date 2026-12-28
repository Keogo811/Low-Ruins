"""La Couseuse : elle a cousu ensemble ce qu'elle a trouvé. Trop de bras, trop de dents."""
from tete import *
from voir import voir
r=np.random.default_rng(21); MAT['fil']=([.012,.009,.008],.35); MAT['cicat']=([.15,.035,.03],.55)
def faire():
    P=[]; c=A(0,1.02,0); T=Terre((-1.62,-.02,-1.5),(1.62,2.42,1.62),.0072); pale={'peau':([.30,.235,.195],.25)}
    # le corps : des torses fondus
    for q,s,R in ((c,(.33,.29,.36),None),(c+A(.12,.10,-.16),(.24,.22,.22),rot(Z,.5)),(c+A(-.16,-.04,-.10),(.22,.25,.26),rot(X,.4)),(c+A(0,-.16,.04),(.22,.18,.24),None)): T.boule(q,s,'peau',.10,1,R)
    # la gueule : ronde, sans lèvres
    m=c+A(0,-.02,.33); T.boule(m+A(0,0,-.05),(.235,.245,.10),'cicat',.05); T.boule(m+A(0,0,.05),(.165,.175,.16),'gorge',.03,-1); T.os(m,m+A(0,.02,-.30),.13,.06,'gorge',.03,-1)
    VIS=[(np.array(q,float),k,ou,ti) for q,k,ou,ti in (((.05,1.0,.62),1.3,.95,2.85),((.98,.05,.50),1.15,.75,.35),((-.98,.12,.42),1.15,.6,-.5),((.45,.35,-1.0),1.15,.9,.2),((-.62,-.05,-.9),1.1,.4,1.2))]; OV=[T.vers(c,q,.075*k) for q,k,_,_ in VIS]
    # les bras, plantés tout autour
    pieds=[]; n=9
    for j in range(n):
        a=-1.15+j*(2.3+3.14)/ (n-1)+.12*(r.random()-.5) if False else (j+.5)/n*6.283+.10*(r.random()-.5); av=A(np.sin(a),0,np.cos(a)); 
        if abs(np.sin(a))<.25 and np.cos(a)>0: a+=.45; av=A(np.sin(a),0,np.cos(a))
        S=c+av*.27+A(0,.06*r.random(),0); E=c+av*(.72+.10*r.random())+A(0,.52+.20*r.random(),0); W=A(av[0]*(1.18+.16*r.random()),.185,av[2]*(1.18+.16*r.random())); pieds.append((a,S,E,W))
    leve=(0.55,c+A(.13,.23,.12),c+A(.30,.72,.22),c+A(.16,1.12,.52)); tend=(-.3,c+A(-.2,.12,.22),c+A(-.46,.40,.55),c+A(-.30,.12,.98))
    for a,S,E,W in pieds+[leve,tend]:
        d_=E-S; Lb=np.linalg.norm(d_); T.os(S-d_/Lb*.08,S+d_*.35,.058,.047,'peau',.045); T.os(S+d_*.3,E,.044,.034,'peau',.03); T.boule(E,(.046,.046,.046),'peau',.022); T.boule(E+A(0,.026,0),.027,'peau',.016)
        V,F,co=avant_bras(E,W,A(-np.sin(a),.25,-np.cos(a)) if W[1]<.3 else A(0,-.2,1),'R' if r.random()<.5 else 'L',.92,1.35); T.corps(V,F,'peau',.022,**co)
        q=S+d_*.42; f=d_/Lb; u=np.cross(f,(.2,.3,.9)); u/=np.linalg.norm(u); v=np.cross(f,u) # la couture qui tient chaque bras
        for k in range(11): w=k/11*6.283; o=q+(u*np.cos(w)+v*np.sin(w))*.0455; T.os(o-f*.017,o+f*.017,.0034,.0034,'fil',.002)
        T.fil([q+(u*np.cos(w)+v*np.sin(w))*.046 for w in np.linspace(0,6.283,18)],.0065,.0065,'cicat',.012)
        for k in range(4): w=r.random()*6.28; o=(u*np.cos(w)+v*np.sin(w)); T.fil([S+d_*t+o*.043*(1-.2*t) for t in np.linspace(.45,.95,6)],.0042,.003,'peau',.012) # les tendons
    # les coutures du corps
    def couture(pts):
        S=[T.vers(c,p-c,.002,.44) for p in pts]; T.fil(S,.011,.011,'cicat',.016); L=0; av=S[0]
        for a_,b_ in zip(S,S[1:]):
            L+=np.linalg.norm(b_-a_)
            if L>.036: L=0; t=(b_-a_)/np.linalg.norm(b_-a_); nn=(b_-c)/np.linalg.norm(b_-c); u=np.cross(t,nn); T.fil([b_-u*.026-nn*.004,b_-u*.010+nn*.006,b_+u*.010+nn*.006,b_+u*.026-nn*.004],.0036,.0036,'fil',.002)
    for q in range(5): e=r.normal(size=3); e/=np.linalg.norm(e); u=np.cross(e,(0,1,.1)); u/=np.linalg.norm(u); v=np.cross(e,u); h_=.08*r.normal(); couture([c+e*h_+(u*np.cos(w)+v*np.sin(w))*.3 for w in np.linspace(.2,.2+3.6+r.random()*2,64)])
    for j in range(26): # ce qui pend dessous
        a=r.random()*6.283; q=T.sur(c+A(0,-.1,0),(np.sin(a)*.6*r.random(),-1,np.cos(a)*.6*r.random()),.01); L=.08+.32*r.random()**2; T.fil([q,q+A(.01*r.normal(),-L*.5,.01*r.normal()),q+A(.02*r.normal(),-L,.02*r.normal())],.008,.004,'boyau' if j%3 else 'tendon',.012)
    for j in range(3): a=j*2.1+.4; T.fil([T.sur(c,(np.sin(a)*.5,-1,np.cos(a)*.5),.02)+A(np.sin(t*5+j)*.05,-.16*np.sin(t*np.pi)+.0*t,np.cos(t*4+j)*.05)+A(.16*(t-.5)*np.cos(a),0,-.16*(t-.5)*np.sin(a)) for t in np.linspace(0,1,14)],.021,.019,'boyau',.012)
    T.grain(.010,(16,16,16)); T.grain(.006,(48,48,48)); V,F=T.tirer(46000); no=['peau','cicat','gorge','fil','boyau','tendon']; C,_=peindre(T,V,no,.006,1.25,pale); C=saigner(C,V,[m],.25,.85,.30); C=saigner(C,V,[S for _,S,_,_ in pieds[::2]],.07,.8,.15)
    for a,S,E,W in pieds: C=saigner(C,V,[A(W[0],.0,W[2])],.24,.75,.1)
    P.append((V,F,C))
    # les dents de la gueule, une à une, sur trois rangs
    D=Terre(m-A(.26,.26,.26),m+A(.26,.27,.14),.0032)
    for q,(R_,z,nb,l) in enumerate(((.182,.045,30,.062),(.150,-.02,26,.052),(.118,-.09,20,.044))):
        for j in range(nb): w=j/nb*6.283+q*.1+.05*r.normal(); o=A(np.cos(w),np.sin(w)*1.05,0); b_=m+o*R_+A(0,0,z); i_=-o; L=l*(.65+.6*r.random()); D.os(b_+o*.012,b_+i_*.004,.0125,.0105,'gencive',.006); D.os(b_,b_+i_*L*.6+A(0,0,.010),.0084,.0066,'dent',.003); D.os(b_+i_*L*.6+A(0,0,.010),b_+i_*L+A(0,0,.004),.0066,.0022,'dent',.003)
    D.grain(.002,(90,90,90)); V,F=D.tirer(15000,60); C,_=peindre(D,V,['dent','gencive'],.003); b=bruit(V,40); C[:,:3]*=(.55+.7*b)[:,None]; P.append((V,F,C))
    # les visages, cousus à même la peau
    for q,(dirn,k,ou,ti) in enumerate(VIS):
        n=np.array(dirn,float); n/=np.linalg.norm(n); o=OV[q]; z=n; x=np.cross((0,1,0) if abs(n[1])<.9 else (0,0,-1),z); x/=np.linalg.norm(x); y=np.cross(z,x); R=np.stack([x,y,z],1)@rot(Z,ti); K=Terre(o-.2*k,o+.2*k,.0031); tete(K,R=R,c=(0,1.735,.06),o=o,ouvre=ou,k=k,cou=1.60,creux=1.25,rng=np.random.default_rng(q)); K.grain(.004,30); V,F=K.tirer(11000); C,_=peindre(K,V,['peau','chair','gorge','dent','gencive','oeil','pupille'],.0026,1.2,pale); b_=o+R@(A(0,-.045,.10)*k); C=saigner(C,V,[b_],.055*k,1,.2); P.append((V,F,C))
        tr=[]; # couture autour du visage
        for w in np.linspace(0,6.283,40): p=T.vers(c,o+(x*np.cos(w)+y*np.sin(w))*.125*k-c,-.004,.46); tr.append(p)
        v_,f_=tube(tr,.0085,6); P.append((v_,f_,np.array([.17,.03,.025,.7])))
        for j in range(0,40,2): p=tr[j]; g_=p-(o+n*0); g_=g_-n*(g_@n); g_/=np.linalg.norm(g_)+1e-9; v_,f_=tube([p-g_*.03+n*.004,p-g_*.008+n*.013,p+g_*.012+n*.011,p+g_*.032-n*.002],.0036,5); P.append((v_,f_,np.array([.010,.008,.007,.4])))
    # l'aiguille, et son fil
    W=leve[3]; h_=W+A(-.02,.17,.10); v_,f_=tube([h_+A(-.17,-.12,.10),h_,h_+A(.06,.045,-.035)],[.0008,.0055,.0045],7); P.append((v_,f_,np.array([.42,.40,.37,.85]))); ch=[h_+A(.06,.045,-.035)]+[h_+A(.06+.10*np.sin(t*2.2),.045-1.05*t**1.4,-.035+.55*t+.06*np.sin(t*6)) for t in np.linspace(.08,1,26)]; v_,f_=tube(ch,.0026,4); P.append((v_,f_,np.array([.05,.006,.006,.6])))
    return joindre(*P)
if __name__=='__main__':
    V,F,C=faire(); V[:,1]-=V[:,1].min(); ecrire('couseuse.bin',V,F,C); np.savez('/tmp/couseuse.npz',V=V,F=F,C=C); voir(V,F,C,[(.25,1.05,4.0,40),(.12,1.1,1.75,34),(1.25,1.1,2.1,36),(2.9,1.05,4.0,40)],'couseuse.jpg',600,600)
