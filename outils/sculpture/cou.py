"""Le Cou cassé : elle est restée debout. Sa tête, non."""
from tete import *
from voir import voir
r=np.random.default_rng(8)
def faire():
    P=[]; pose=[g('upperarm01',Z,-.92),d('upperarm01',Z,.86),['spine03',X,-.10],['spine01',X,.16],['spine03',Z,.07],g('upperleg01',X,-.05),d('upperleg01',X,.06),g('lowerleg01',X,.12),['upperleg01_L',Y,-.25],['upperleg01_R',Y,.3],g('lowerarm01',Z,.12),d('lowerarm01',X,.95),d('lowerarm01',Z,.3)]
    V,F,B=humain(pose,'cou'); E=A(.84,1.16,.80); neck=B['neck01']; V2,F2=V,F; W=V2*E
    # les bras s'allongent, sans fin
    for s,q in ((1,'L'),(-1,'R')):
        S=B[f'upperarm01_{q}']; m=(V2[:,0]*s>.17); y=np.clip((S[1]-.12-V2[:,1])/.7,0,1)*m*liss(.16,.23,V2[:,0]*s); W[:,1]-=y*.24
    T=Terre((-.52,-.03,-.36),(.52,2.12,.5),.0052); T.corps(W,F2,'peau',.01,coupes=[((neck+A(0,.035,-.03))*E,(0,-1,-.45)),((neck+A(0,-.01,.07))*E,(0,-1,-1.2))])
    c=neck*E; bout=c+A(.075,.075,.035); h=A(.245,1.885,.075)
    # l'échine sort par la cassure
    ech=[c+A(-.005,-.12,-.035),c+A(0,-.02,-.025),c+A(.03,.075,-.02),c+A(.095,.105,.0),c+A(.155,.06,.02)]
    T.fil([c+A(0,-.09,.0),c+A(.01,.0,.0),c+A(.045,.06,.0),c+A(.11,.045,.02),h+A(-.03,.045,-.01)],.047,.043,'peau',.03); T.fil([c+A(.01,-.02,.03),c+A(.07,.035,.045),h+A(-.05,.01,.02)],.022,.020,'tendon',.012)
    T.boule(c+A(.045,.110,-.004),(.05,.030,.036),'chair',.012,-1); p=np.array(ech[1:4])
    for j in range(6): q=p[0]+(p[2]-p[0])*j/5+A(0,.030*np.sin(j/5*np.pi)+.012,0); T.boule(q,(.021,.015,.019),'os',.004); T.os(q,q+A(-.012,.024,-.012),.007,.004,'os',.004); T.os(q+A(0,0,-.018),q+A(0,.008,.022),.006,.005,'os',.003)
    for j in range(7): a=r.random()*6.28; T.fil([c+A(.02+.02*np.cos(a),.05,.03*np.sin(a)),c+A(.05+.03*r.random(),.09+.03*r.random(),.035*np.sin(a)),c+A(.10+.02*r.random(),.07,.03*np.sin(a))],.0045,.0025,'tendon',.004)
    # maigre : côtes, clavicules, hanches, genoux
    axe=lambda y:A(np.interp(y,[1.1,1.8],[B['spine05'][0],B['spine01'][0]])*.84,y,np.interp(y,[1.2,1.5,1.8],[-.0,-.01,-.02]))
    for i_ in range(9):
        y=1.66-i_*.040
        for s in (-1,1):
            l=[]
            for a in np.linspace(.22,2.7,12): p=T.sur(axe(y-.075*np.cos(a)),(np.sin(a)*s,0,np.cos(a)),.0035); l.append(p)
            l=[q for q in l if abs(q[0])<.165]; T.fil(l,.0078,.0078,'peau',.012)
    T.boule(T.sur(axe(1.33),(0,0,1))+A(0,0,.02),(.095,.10,.045),'peau',.05,-1)
    for s in (-1,1): T.fil([T.sur(A(s*x,1.745+.01*abs(x-.08)/.08,-.03),(0,.45,1),.003) for x in (.015,.05,.09,.13)],.0095,.0095,'peau',.014); T.boule((s*.105,1.215,.035),(.022,.045,.035),'peau',.03)
    T.grain(.006,(70,12,70)); T.grain(.006,(18,14,18)); V,F=T.tirer(30000); no=['peau','tendon','chair','os']; pale={'peau':([.27,.255,.225],.25)}; C,_=peindre(T,V,no,.005,1.2,pale); C=saigner(C,V,[c+A(.05,.10,.0)],.085,1,.55); C=saigner(C,V,[A(.0,1.12,.03)],.10,.9,.95); P.append((V,F,C))
    # la tête pend, à l'envers, retenue par la peau
    R=rot(Z,-2.25)@rot(X,.0)@rot(Y,-.15); R=rot(Y,.30)@R; K=Terre((.02,1.52,-.16),(.46,2.04,.30),.0027); tete(K,R=R,c=(0,1.70,.04),o=h,ouvre=.75,k=1.0,cou=1.645,larg=.92,creux=1.1); K.grain(.0025,60); K.grain(.0035,24); V,F=K.tirer(24000); C,_=peindre(K,V,['peau','chair','gorge','dent','gencive','oeil','pupille'],.0024,1.1,pale); m_=(A(0,1.69,.15)-A(0,1.70,.04))@R.T+h; C=saigner(C,V,[m_],.055,1,.3); P.append((V,F,C))
    # ses cheveux, mouillés, tombent droit
    HV,HF,HC=[],[],[]
    for j in range(230):
        a=r.random()*6.283; t=np.arccos(1-r.random()*1.05); n=A(np.sin(t)*np.cos(a),np.cos(t),np.sin(t)*np.sin(a)-.18); n/=np.linalg.norm(n)
        if n[2]>.62 and n[1]<.72: continue
        q=(n*A(.072,.093,.092)+A(0,1.785,.062)-A(0,1.70,.04))@R.T+h; dirn=n@R.T; L=.75+.75*r.random(); N=15; p=[q]; v=dirn*.020+A(0,-.004,0); w=r.random()*6
        for i_ in range(N): v=v*.62+A(.0035*np.sin(i_*.8+w),-L/N*.42,.0035*np.cos(i_*.7+w)); p.append(p[-1]+v*1.0)
        p=np.array(p); p[:,1]=np.maximum(p[:,1],.02); v_,f_=tube(p,np.linspace(.0062,.0016,N+1)*(.7+.6*r.random()),3,.5); HV.append(v_); HF.append(f_); HC.append(np.array([.010,.0085,.0085,.62])*(.7+.6*r.random()))
    P+=list(zip(HV,HF,HC))
    # sa robe : ce qu'il en reste
    def robe(k):
        def f(u,v): a=(u-.5)*6.283; y=1.665*(1-v)+(.30+.0*u)*v; ev=liss(0,.25,v)*0+v; R_=.158+.004*np.sin(a*2+k)+(-.022*np.exp(-((ev-.27)/.13)**2)+.145*ev**1.5)+.022*ev*np.sin(a*9+k+3*v)+.012*ev*np.sin(a*17+k*2); x,z=np.sin(a)*R_*1.02,np.cos(a)*R_*.88; z=z-.015+.03*v; return np.stack([x+.01*np.sin(y*9+k),y+.02*np.sin(a*3+k),z],1)
        n=lambda u,v:bruit(np.array([[u*22,v*3.2,k]]),1.)[0]*.62+bruit(np.array([[u*60,v*9,k]]),1.)[0]*.38
        return nappe(f,150,54,lambda u,v:n(u,v)<1.02-.72*max(0,v-.34)/.66 and not(v<.10+.09*np.cos((u-.5)*6.283)**2+.05*n(u*3,.2) and abs(abs(u-.5)-.13)>.018))
    for k,c_,s in ((0.,(.030,.027,.031),1.),(2.3,(.048,.043,.047),1.045)):
        v_,f_=robe(k); v_=v_*A(s,1,s); n=normales(v_,f_); v_=v_; b=bruit(v_,(30,5,30)); col=np.zeros((len(v_),4)); col[:,:3]=np.array(c_)*(.55+.9*b)[:,None]; col[:,3]=.35+.5*liss(.45,.7,bruit(v_,6)); bas_=liss(1.2,.5,v_[:,1])*liss(.45,.65,bruit(v_+5,(14,3,14))); col[:,:3]=col[:,:3]*(1-bas_[:,None]*.8)+A(.05,.004,.004)*bas_[:,None]*.8; P.append((v_,f_,col))
    return joindre(*P)
if __name__=='__main__':
    V,F,C=faire(); V[:,1]-=V[:,1].min(); ecrire('cou.bin',V,F,C); np.savez('/tmp/cou.npz',V=V,F=F,C=C); voir(V,F,C,[(.3,1.06,3.9,36),(.35,1.78,1.15,34,.1),(-1.0,1.06,3.9,36),(2.6,1.06,3.9,36)],'cou.jpg',480,720)
