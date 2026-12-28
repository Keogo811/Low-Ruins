"""Le Sonneur : un mort sans tête, cloué à son joug. La tête est dans la cloche."""
from tete import *
from voir import voir
r=np.random.default_rng(33)
def faire():
    P=[]; pale={'peau':([.19,.165,.13],.28)}
    pose=[g('upperarm01',Z,.66),d('upperarm01',Z,-.66),g('lowerarm01',Z,.12),d('lowerarm01',Z,-.12),g('lowerarm01',X,.30),d('lowerarm01',X,.30),['spine05',X,.10],['spine03',X,.26],['spine01',X,.22],g('upperleg01',X,-.62),g('lowerleg01',X,.80),g('foot',X,-.15),d('upperleg01',X,.10),d('lowerleg01',X,.42),d('foot',X,-.3),g('upperleg01',Z,.12),d('upperleg01',Z,-.10)]
    V,F,B=humain(pose,'son'); E=A(1.30,1.30,1.24); W=V*E; B={k:v*E for k,v in B.items()}; N=B['neck01']
    T=Terre((-1.22,W[:,1].min()-.03,-.62),(1.22,2.32,.86),.0068); ax=(B['spine01']-B['spine03']); ax/=np.linalg.norm(ax); av0=np.cross(A(1,0,0),ax); T.corps(W,F,'peau',.012,coupes=[(N+ax*.005-av0*.03,-ax-av0*.5),(N-ax*.012+av0*.07,-ax-av0*1.3)])
    # maigre : côtes, échine, omoplates, ventre creux
    b0,b1=B['spine05'],B['spine01']
    axe=lambda t:b0+(b1-b0)*t; av=np.cross(A(1,0,0),ax)
    for i_ in range(10):
        t=1.02-i_*.085
        for s in (-1,1):
            l=[T.sur(axe(t-.10*np.cos(a)),A(np.sin(a)*s,0,0)+av*np.cos(a),.004,.3) for a in np.linspace(.25,2.8,13)]; l=[q for q in l if abs(q[0])<.235]; T.fil(l,.0105,.0105,'peau',.015)
    T.boule(T.sur(axe(.12),av)+av*.02,(.13,.13,.07),'peau',.07,-1)
    for i_ in range(15): q=T.sur(axe(-.1+i_*.082),-av,.0,.3); T.boule(q,(.017,.020,.022),'peau',.02)
    # le cou : tranché, mal
    T.os(N-ax*.02,N+ax*.035,.075,.066,'peau',.03); T.boule(N+ax*.065,(.058,.030,.058),'chair',.012,-1); T.fil([N-ax*.02-av*.02,N+ax*.10-av*.03,N+ax*.15-av*.02],.021,.017,'os',.006); T.boule(N+ax*.10-av*.028,(.030,.013,.026),'os',.004); T.boule(N+ax*.145-av*.022,(.028,.012,.025),'os',.004)
    T.fil([N-ax*.01+av*.028,N+ax*.055+av*.034],.020,.018,'tendon',.006); T.os(N+ax*.02+av*.031,N+ax*.10+av*.037,.0125,.0125,'gorge',.003,-1)
    for j in range(26): a=j/26*6.283+r.random()*.2; o=A(1,0,0)*np.cos(a)+av*np.sin(a); q=N+ax*.03+o*.062; L=.02+.05*r.random(); T.fil([q-ax*.02,q+ax*L*.6+o*.010*r.normal(),q+ax*L-o*.02*r.random()],.0085,.0035,'chair' if j%2 else 'peau',.008)
    # le joug : une poutre, les poignets cloués, du barbelé
    wr=[B['wrist_L'],B['wrist_R']]; y=(wr[0][1]+wr[1][1])/2; z=(wr[0][2]+wr[1][2])/2; ya=max(N[1]-.02,y); J=A(0,y,z)
    P0=T.tirer
    T.grain(.010,(20,12,20)); T.grain(.006,(60,24,60)); V,F=T.tirer(38000); C,_=peindre(T,V,['peau','chair','gorge','os','tendon'],.006,1.7,pale); C=saigner(C,V,[N+ax*.04],.16,1,.95); C=saigner(C,V,[N+av*.10-ax*.08],.13,.95,1.1); C=saigner(C,V,wr,.075,1,.35); P.append((V,F,C))
    D=Terre((-1.12,y-.20,z-.24),(1.12,y+.16,z+.16),.0062); L=1.06
    q=[A(x,y+.018*np.sin(x*3),z-.075) for x in np.linspace(-L,L,20)]; D.fil(q,.070,.062,'bois',.03); D.grain(.022,(3,30,30)); D.grain(.008,(9,90,90))
    for s in (-1,1): D.os(A(s*1.0,y,z-.075),A(s*1.08,y,z-.075),.055,.03,'bois',.02,-1)
    V,F=D.tirer(9000); b=bruit(V,(3,60,60)); C=np.zeros((len(V),4)); C[:,:3]=A(.085,.055,.034)*(.35+1.2*b)[:,None]; C[:,3]=.05; C=saigner(C,V,wr,.13,1,.25); P.append((V,F,C))
    for s,w_ in zip((1,-1),wr):
        v_,f_=tube([w_+A(0,.0,-.12),w_+A(0,.0,.02),w_+A(.004,.004,.075)],[.0075,.0075,.007],8); P.append((v_,f_,np.array([.10,.055,.035,.4]))); v_,f_=tube([w_+A(.004,.004,.070),w_+A(.0045,.0045,.078),w_+A(.005,.005,.084)],[.019,.021,.012],9); P.append((v_,f_,np.array([.09,.05,.032,.35])))
        ce=[A(s*(.36+.50*t),y-.0+.092*np.cos(t*47),z-.055+.100*np.sin(t*47)) for t in np.linspace(0,1,120)]; v_,f_=tube(ce,.0045,4); P.append((v_,f_,np.array([.085,.045,.030,.25])))
        for j in range(2,118,4): u=r.normal(size=3); u/=np.linalg.norm(u); v_,f_=tube([ce[j]-u*.021,ce[j],ce[j]+u*.021],[.0008,.0036,.0008],4); P.append((v_,f_,np.array([.10,.055,.035,.3])))
    # la cloche, fendue, verte
    G=A(0,y-.36,z+.40); prof=np.array([(0,.0),(.10,.004),(.155,.02),(.185,.055),(.200,.12),(.212,.22),(.232,.34),(.262,.46),(.305,.57),(.352,.655),(.388,.70),(.392,.715),(.378,.722),(.352,.700),(.300,.610),(.250,.48),(.218,.34),(.196,.20),(.180,.10),(.140,.05),(0,.035)]); k=1.02; na=160
    s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]; u=np.linspace(0,s_[-1],90); R_=np.interp(u,s_,prof[:,0])*k; Y_=-np.interp(u,s_,prof[:,1])*k; an=np.linspace(0,2*np.pi,na,endpoint=False); UU,AA=np.meshgrid(np.arange(90),an,indexing='ij'); rr=R_[UU]; yy=Y_[UU]; dehors=UU<44
    for h0,am in ((-.135,.010),(-.155,.006),(-.50,.010),(-.525,.007),(-.655,.010)): rr=rr+dehors*am*np.exp(-((yy-h0*k)/.006)**2)
    pv=np.stack([rr*np.sin(AA),yy,rr*np.cos(AA)],2).reshape(-1,3); cab=(bruit(pv,(9,9,9))-.5)*.016+(bruit(pv,40)-.5)*.005; pv=pv*(1+cab[:,None]*A(1,0,1)*2); f_=[]
    fente=lambda a,y_:abs(np.angle(np.exp(1j*(a-.55-.10*np.sin(y_*19)-.05*np.sin(y_*47)))))<(.034+.13*max(0,-y_-.38)**1.2)
    for a_ in range(89):
        for b_ in range(na):
            if Y_[a_]<-.36*k and fente(an[b_]+np.pi/na,Y_[a_]): continue
            q=a_*na+b_; q2=a_*na+(b_+1)%na; f_+=[(q,q+na,q2),(q2,q+na,q2+na)]
    f_=np.array(f_,np.int32); Rb=rot(X,-.16)@rot(Z,.07); vb=pv@Rb.T+G; pat=bruit(pv,(6,3,6))*.55+bruit(pv,(26,9,26))*.45; col=np.zeros((len(pv),4)); co=liss(.42,.62,pat); col[:,:3]=A(.088,.055,.027)*(1-co[:,None])+A(.040,.078,.066)*co[:,None]; col[:,:3]*=(.35+1.1*bruit(pv,60))[:,None]; col[:,3]=.45*(1-co); ded=(~dehors).reshape(-1); col[ded,:3]*=.45; col=saigner(col,vb,[G+Rb@A(.16,-.70,.36),G+Rb@A(-.1,-.71,.38)],.10,.9,.1); P.append((vb,f_,col))
    v_,f2=tube([G+A(np.sin(w)*.055,.045-.055*np.cos(w)*-1-.045,np.cos(w*1)*.0)+A(0,.03,0) for w in np.linspace(-1.9,1.9,16)],.019,8); P.append((v_,f2,np.array([.11,.075,.035,.4])))
    for s in (-1,1): # deux chaînes jusqu'à la poutre
        a_,b_=G+A(s*.03,.05,0),A(s*.17,y-.03,z-.02); n=9; dr=(b_-a_)/n
        for j in range(n+1): o=a_+dr*j; e=dr/np.linalg.norm(dr); w=np.cross(e,(0,0,1) if j%2 else (1,.2,0)); w/=np.linalg.norm(w); t=np.linspace(0,6.283,12); v_,f2=tube([o+e*np.sin(q)*.031+w*np.cos(q)*.018 for q in t],.0072,5); P.append((v_,f2,np.array([.075,.045,.032,.4])))
    # sa tête : le battant
    h=G+Rb@A(.015,-.87,.05); R=rot(X,-.12)@rot(Y,.18)@rot(Z,-.13); K=Terre(h-.25,h+.25,.0032); k_=1.28; tete(K,R=R,c=(0,1.745,.06),o=h,ouvre=.62,k=k_,cou=1.60,creux=1.3); K.grain(.004,28); V,F=K.tirer(20000); C,_=peindre(K,V,['peau','chair','gorge','dent','gencive','oeil','pupille'],.0026,1.35,pale); C=saigner(C,V,[h+R@(A(0,-.045,.11)*k_)],.06,1,.3); C=saigner(C,V,[h+R@(A(0,-.15,.0)*k_)],.09,1,.3); C=saigner(C,V,[h+R@(A(-.04,.10,.05)*k_)],.05,.9,.25); P.append((V,F,C))
    for j in range(46): # pendue par les cheveux
        a=r.random()*6.283; q=h+R@(A(.055*np.sin(a),.105+.02*r.random(),.055*np.cos(a))*k_); t_=G+Rb@A(.02*r.normal(),-.32,.02*r.normal()); v_,f2=tube([q,q*.6+t_*.4+A(.02*np.sin(a),.03,.02*np.cos(a)),t_],[.0055,.0045,.003],4); P.append((v_,f2,np.array([.014,.011,.010,.5])))
    for j in range(90):
        a=r.random()*6.283; t=.35+r.random()*.75; n=A(np.sin(t)*np.sin(a),np.cos(t),np.sin(t)*np.cos(a)*1.1-.1); 
        if n[2]>.5 and n[1]<.75: continue
        q=h+R@((n*A(.076,.098,.096)+A(0,.035,.005))*k_); L=.10+.20*r.random(); v_,f2=tube([q,q+R@(n*.012)-A(0,L*.4,0),q+R@(n*.016)-A(.01*r.normal(),L,.01*r.normal())],[.0055,.004,.0014],3); P.append((v_,f2,np.array([.014,.011,.010,.6])))
    # un pagne de toile à sac
    hp=B['root']; an_=lambda u:(u-.5)*6.283
    def pagne(u,v): a=an_(u); R1=.232+.07*v+.02*v*np.sin(a*11)+.012*v*np.sin(a*19+1); return np.stack([np.sin(a)*R1,hp[1]+.02-v*(.50+.05*np.sin(a*3))+.015*np.sin(a*5),np.cos(a)*(R1*.92+.10*(np.cos(a)>0)*np.cos(a)**2)+hp[2]+.02+.05*v*np.cos(a)],1)
    n=lambda u,v:bruit(np.array([[u*26,v*2.5,4]]),1.)[0]*.6+bruit(np.array([[u*70,v*8,4]]),1.)[0]*.4
    v_,f_=nappe(pagne,130,34,lambda u,v:n(u,v)<1.05-.75*max(0,v-.3)/.7); b=bruit(v_,(40,8,40)); col=np.zeros((len(v_),4)); col[:,:3]=A(.095,.072,.048)*(.4+1.1*b)[:,None]; col[:,3]=.08; col=saigner(col,v_,[hp+A(.05,.0,.25)],.2,.9,.6); P.append((v_,f_,col))
    v_,f2=tube([hp+A(np.sin(w)*.245,.012+.01*np.sin(w*3),np.cos(w)*(.225+.09*(np.cos(w)>0)*np.cos(w)**2)+.02) for w in np.linspace(0,6.283,40)],.014,6); P.append((v_,f2,np.array([.10,.075,.045,.1])))
    return joindre(*P)
if __name__=='__main__':
    V,F,C=faire(); V[:,1]-=V[:,1].min(); ecrire('sonneur.bin',V,F,C); np.savez('/tmp/sonneur.npz',V=V,F=F,C=C); voir(V,F,C,[(.35,1.15,4.4,38),(.2,1.0,2.0,36),(-.9,1.6,2.4,36),(2.7,1.15,4.4,38)],'sonneur.jpg',600,680)
