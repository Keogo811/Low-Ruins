"""Le Crieur : il a crié si fort que sa poitrine s'est ouverte."""
from tete import *
from voir import voir
r=np.random.default_rng(14); MAT['poumon']=([.26,.075,.07],.8); MAT['nerf']=([.36,.27,.17],.5)
def faire():
    P=[]; pale={'peau':([.24,.205,.18],.28)}; T=Terre((-1.16,-.02,-.72),(1.16,3.18,.98),.0078)
    dos=A(0,2.02,-.15); T.boule(dos,(.35,.64,.215),'peau',.05); T.boule(dos+A(0,.42,-.02),(.40,.20,.17),'peau',.12); T.boule((0,1.30,-.10),(.165,.125,.13),'peau',.06); T.os((0,1.62,-.16),(0,1.32,-.12),.075,.09,'peau',.06)
    T.boule((0,2.00,.10),(.285,.55,.235),'chair',.05,-1); T.boule((0,1.62,.13),(.20,.25,.20),'chair',.05,-1)
    # l'échine : dehors dans le dos, dedans dans le ventre
    for j in range(26):
        y=1.36+j*.054; z=np.interp(y,[1.3,1.6,2.1,2.7],[-.215,-.27,-.365,-.27]); T.boule((0,y,z),(.030,.024,.036),'peau',.03); T.os((0,y,z),(0,y-.022,z-.045),.013,.006,'peau',.016)
        z2=np.interp(y,[1.3,1.6,2.1,2.7],[-.03,-.095,-.13,-.08]); T.boule((0,y,z2),(.036,.021,.030),'os',.010); [T.os((0,y,z2),(s*.060,y+.006,z2-.008),.012,.008,'os',.008) for s in (-1,1)]
    # les côtes : elles se sont ouvertes comme des doigts
    for j in range(11):
        y=2.50-j*.088; g_=np.sin((j+.8)/11.6*np.pi)**.6
        for s in (-1,1):
            e=1+.10*r.normal(); o=.10+.10*r.random(); l=[A(s*.045,y,-.12),A(s*.20,y+.01,-.12),A(s*.325*g_+s*.03,y-.03,.02),A(s*(.36*g_+.02),y-.075,.20*e),A(s*(.30*g_+o*.3),y-.11,.36*e*g_+.05),A(s*(.17*g_+o),y-.12+.03*r.normal(),(.50*e)*g_+.05)]
            t=np.linspace(0,1,16); q=np.array(l); from_=np.linspace(0,1,6); q=np.stack([np.interp(t,from_,q[:,k]) for k in range(3)],1); q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4; q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
            T.fil(q[:7],.025,.021,'chair',.02); T.fil(q[4:],.0195,.0075,'os',.008)
            if j<10 and r.random()<.8: # la peau qui reste entre deux côtes
                k=int(7+3*r.random()); a_,b_=q[k],q[k]+A(s*-.01,-.085,-.01); T.fil([a_,(a_+b_)/2+A(-s*.012,0,-.012),b_],.0085,.006,'chair',.012); a_=q[k-2]; T.fil([a_,a_+A(-s*.02,-.10-.16*r.random(),.02*r.normal())],.009,.003,'peau',.012)
    # dedans
    T.boule((.155,2.17,-.0),(.105,.235,.115),'poumon',.02); T.boule((-.15,2.12,-.01),(.095,.215,.11),'poumon',.02); c=A(-.045,1.99,.115); T.boule(c,(.082,.105,.078),'coeur',.012,1,rot(Z,.45)); T.boule(c+A(.03,.07,.0),(.05,.045,.05),'coeur',.02)
    T.fil([c+A(.02,.09,0),c+A(.035,.19,-.01),c+A(.0,.25,-.05),c+A(-.05,.22,-.10)],.024,.020,'coeur',.01); T.fil([c+A(-.02,.09,.01),c+A(-.05,.20,.01),c+A(-.09,.30,-.02)],.017,.013,'nerf',.01); T.fil([(0,2.72,-.02),(0,2.5,.03),(.0,2.36,.03)],.030,.028,'nerf',.012)
    for j in range(9): a=r.random()*6.28; T.fil([c+A(.05*np.cos(a),.05*np.sin(a),.05),c+A(.09*np.cos(a+.5),.10*np.sin(a+.5),.045),c+A(.2*np.cos(a+.7),.22*np.sin(a+.7),-.04)],.0055,.003,'nerf',.006)
    # le ventre s'est vidé
    for n_,(x,ph,L) in enumerate(((.02,0,1.12),(-.10,2.0,.80),(.11,4.1,.58),(-.02,1.1,1.0))):
        t=np.linspace(0,1,40); q=np.stack([x+.085*np.sin(t*15+ph)*(1-.35*t)+.04*np.sin(t*4+ph),1.62-L*t+.045*np.cos(t*15+ph),.13+.055*np.cos(t*9+ph)+.10*np.sin(t*2.6)],1); T.fil(q,.031,.023,'boyau',.010)
    for j in range(22): a=r.random()*3.4-1.7; q=A(.24*np.sin(a),1.48+.1*r.random(),.02+.16*np.cos(a)); L=.10+.42*r.random()**2; T.fil([q,q+A(.015*r.normal(),-L*.5,.01),q+A(.03*r.normal(),-L,.02*r.normal())],.012,.0035,'peau' if j%2 else 'chair',.014)
    # quatre échasses
    mains=[]
    for s,q in ((1,'L'),(-1,'R')):
        S=A(s*.36,2.47,-.12); E=A(s*.80,2.12+.05*s,-.44); W=A(s*(.86+.03*s),.205,.34-.10*s); mains.append(W); d_=E-S; T.boule(S,(.095,.095,.095),'peau',.07); T.os(S,S+d_*.5,.078,.062,'peau',.05); T.os(S+d_*.45,E,.060,.045,'peau',.03); T.boule(E,.058,'peau',.03); T.os(E,E+A(s*.02,.05,-.04),.03,.016,'peau',.02)
        V,F,co=avant_bras(E,W,A(0,0,-1),q,1.18,1.75); T.corps(V,F,'peau',.03,**co)
        for k in range(5): w=r.random()*6.28; o=A(np.cos(w),.0,np.sin(w))*.048; T.fil([S+d_*t+o*(1.25-.3*t) for t in np.linspace(.2,.95,7)],.007,.005,'peau',.016); T.fil([E+(W-E)*t+o*(.95-.25*t) for t in np.linspace(.03,.85,12)],.0065,.004,'peau',.016)
        H=A(s*.115,1.27,-.08); G=A(s*.25,.80,.30); C_=A(s*.22,.105,-.12-.06*s); T.os(H,G,.074,.046,'peau',.04); T.boule(G,.052,'peau',.03); V,F,co=jambe(G,C_,A(s*.25,-.35,1),q,.86,1.2); T.corps(V,F,'peau',.03,**co)
    # un cou trop long, qui retombe
    cou=[A(0,2.58,-.13),A(.01,2.78,-.08),A(.04,2.93,.06),A(.09,2.94,.24),A(.14,2.82,.36)]; t=np.linspace(0,1,14); q=np.stack([np.interp(t,np.linspace(0,1,5),np.array(cou)[:,k]) for k in range(3)],1); 
    for _ in range(3): q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    T.fil(q,.085,.052,'peau',.05)
    for j in range(13): d_=q[j+1]-q[j]; u=np.cross(d_,(1,0,0)); u/=np.linalg.norm(u); T.boule(q[j]-u*-.052*(1-.02*j),(.024,.022,.024),'peau',.02)
    for w in (-.8,-.3,.3,.8): T.fil([p+A(np.sin(w)*.062*(1-.35*k/13),-.045*(1-.3*k/13)*np.cos(w),.02) for k,p in enumerate(q)],.0125,.009,'tendon',.014)
    T.grain(.011,(14,9,14)); T.grain(.007,(46,20,46)); V,F=T.tirer(60000); no=['peau','chair','os','poumon','coeur','nerf','boyau','tendon']; C,W_=peindre(T,V,no,.007,1.35,pale); b=bruit(V,(30,30,30)); C[:,:3]*=(.6+.8*b)[:,None]
    C=saigner(C,V,[A(0,2.0,.12)],.30,.55,.5); C=saigner(C,V,[A(s*.3,y,.1) for s in (-1,1) for y in (2.4,2.1,1.8)],.13,.75,.5); C=saigner(C,V,[A(0,1.5,.1)],.26,.8,1.25); C=saigner(C,V,[A(w[0],.02,w[2]) for w in mains],.2,.7,.1); P.append((V,F,C))
    h=A(.165,2.66,.43); R=rot(Y,.18)@rot(Z,-2.72)@rot(X,.30); k=1.42; K=Terre(h-.29,h+.29,.0036); tete(K,R=R,c=(0,1.745,.06),o=h,ouvre=1.05,k=k,cou=1.635,creux=1.45,larg=.94,rng=np.random.default_rng(3))
    for s in (-1,1): K.boule(h+R@(A(s*.0355,.020,.079)*k),.0225*k,'oeil',.002); K.os(h+R@(A(s*.0355,.020,.0995)*k),h+R@(A(s*.0355,.020,.1008)*k),.0026*k,mat='pupille',k=.0008)
    K.grain(.005,26); V,F=K.tirer(24000); C,_=peindre(K,V,['peau','chair','gorge','dent','gencive','oeil','pupille'],.0028,1.3,pale); C=saigner(C,V,[h+R@(A(0,-.065,.10)*k)],.07,1,.3); P.append((V,F,C))
    for j in range(40): # quelques cheveux
        a=r.random()*6.283; t=r.random()*1.1; n=A(np.sin(t)*np.sin(a),np.cos(t),np.sin(t)*np.cos(a)-.15); 
        if n[2]>.45: continue
        q=h+R@((n*A(.074,.096,.094)+A(0,.04,.0))*k); L=.15+.5*r.random(); v_,f_=tube([q,q+R@(n*.014)-A(0,L*.3,0),q+R@(n*.018)-A(.01*r.normal(),L*.65,.01*r.normal()),q+R@(n*.018)-A(.02*r.normal(),L,.02*r.normal())],[.0052,.0042,.003,.001],3); P.append((v_,f_,np.array([.014,.011,.010,.6])))
    return joindre(*P)
if __name__=='__main__':
    V,F,C=faire(); V[:,1]-=V[:,1].min(); ecrire('crieur.bin',V,F,C); np.savez('/tmp/crieur.npz',V=V,F=F,C=C); voir(V,F,C,[(.3,1.55,6.0,38),(.15,2.2,2.5,38),(1.1,1.6,5.4,38),(3.0,1.55,6.0,38)],'crieur.jpg',560,760)
