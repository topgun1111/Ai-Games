# straight -> curly: saç önce titrer, çekilir, sonra tutam tutam kıvrılıp kabarır
HF=[0]
_rg=np.random.default_rng(2); BALL=[]
for i in range(110):
    z=1-2*(i+.5)/110; a=i*2.39996; x,y=math.cos(a)*(1-z*z)**.5,math.sin(a)*(1-z*z)**.5
    if y<-.25 and z<.55 or z<-.75: continue
    BALL.append((x,y,z,.078+.022*_rg.random(),_rg.random()))
ANG=np.linspace(-.25,math.pi+.25,15)
def _add(d,lo,hi,fn,k=.018):  # yalnız parçanın çevresindeki küçük kutuda hesap
    i=[slice(max(0,int((lo[a]-.06-ax[a][0])/H)),max(0,int((hi[a]+.06-ax[a][0])/H)+2)) for a in range(3)]; g=G[i[0],i[1],i[2]]
    if 0 in g.shape: return
    e=fn(g); o=d[i[0],i[1],i[2]]; h=np.clip(.5+.5*(e-o)/k,0,1); d[i[0],i[1],i[2]]=e+(o-e)*h-k*h*(1-h)
def _cap(d,a,b,r1,r2):
    def fn(g): ba=b-a; pa=g-a; h=np.clip(pa@ba/(ba@ba+1e-9),0,1); return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
    m=max(r1,r2); _add(d,np.minimum(a,b)-m,np.maximum(a,b)+m,fn)
def _ball(d,c,r): _add(d,c-r,c+r,lambda g:np.linalg.norm(g-c,axis=-1)-r)
def hairf(h,R):
    f=HF[0]; d=scalp(h,R)
    sway=.05*math.sin(f*.55) if f<15 else .03*math.sin(f*2.6)*(f<26)
    for i,a in enumerate(ANG):
        t=ease((f-19-i*.35)/8) # tutam yukarı toplanır
        if t>=1: continue
        x,y=.335*math.cos(a),.05+.28*math.sin(a); A=h+R@V(x*.9,y*.9,.1); ln=L(.72,.12,t); pr=A; n=14 if t>0 else 1; am=.075*min(1,t*2.2)
        for k in range(1,n+1):
            u=k/n; c=u*(7+4*t)*(t>0); g=L(1,1.25,t)
            q=A+V((x*.16*u+am*math.sin(c))*g+sway*u*u,y*.15*u+am*.7*math.cos(c)*u,-ln*u); _cap(d,pr,q,.062,.055); pr=q
    for x,y,z,r,o in BALL:
        t=(f-24-(1-z)*4-o*4)/6
        if t<=0: continue
        q=pop(t); k=.72+.28*min(q,1.15); _ball(d,h+R@V(x*.44*k,y*.36*k+.07,z*.42*k+.05),max(.02,r*q))
    return d
VAR['hairf']=hairf
g2=dict(mouth=.35,brow=.25); hp=dict(mouth=1,brow=.5)
K=[P(0,hl=V(-.33,-.06,.5),hr=V(.33,-.06,.5),**g2),P(5,hl=V(-.33,-.06,.5),hr=V(.38,-.25,1.0),br=.2,roll=.1,**g2),
 P(10,hl=V(-.33,-.06,.5),hr=V(.40,-.28,1.02),br=.2,roll=-.06,**g2),P(15,hl=V(-.33,-.06,.5),hr=V(.33,-.06,.5),mouth=.1,brow=.9,roll=.0),
 P(19,q=.84,hl=V(-.42,-.1,.5),hr=V(.42,-.1,.5),mouth=0,brow=.9,lid=.9),P(25,q=.82,hl=V(-.42,-.1,.5),hr=V(.42,-.1,.5),mouth=.05,brow=.9,lid=1),
 P(30,q=1.1,hl=V(-.5,-.1,.75),hr=V(.5,-.1,.75),mouth=.3,brow=1),P(34,q=.97,hl=V(-.5,-.15,.95),hr=V(.5,-.15,.95),bl=.15,br=.15,mouth=.6,brow=1,roll=.08),
 P(39,hl=V(-.58,-.2,1.3),hr=V(.58,-.2,1.3),bl=.2,br=.2,roll=-.14,**hp),P(44,hl=V(-.58,-.2,1.33),hr=V(.58,-.2,1.27),bl=.2,br=.2,roll=.16,**hp),
 P(49,hl=V(-.58,-.2,1.27),hr=V(.58,-.2,1.33),bl=.2,br=.2,roll=-.14,**hp),P(56,hl=V(-.58,-.2,1.3),hr=V(.58,-.2,1.3),bl=.2,br=.2,roll=.1,**hp)]
