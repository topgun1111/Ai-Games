def tor(c,R,r0,r1,ax=1):
    p=(G-c.astype(np.float32))@R.astype(np.float32); q=np.sqrt(p[...,0]**2+p[...,2]**2)-r0
    return np.sqrt(q*q+p[...,1]**2)-r1
def scalp(h,R): return np.maximum(ell(h+R@V(0,.03,.03),(.365,.335,.355),R),-ell(h+R@V(0,-.36,-.11),(.31,.30,.33),R))
def straight(h,R):
    d=[scalp(h,R)]
    for a in np.linspace(-.25,math.pi+.25,15):
        x,y=.335*math.cos(a),.05+.28*math.sin(a); d.append(cap(h+R@V(x*.9,y*.9,.1),h+V(x*1.06,y*1.05,-.62),.062,.05))
    return smin(d,.022)
def curly(h,R):
    d=[]; rg=np.random.default_rng(2)
    for i in range(110):
        z=1-2*(i+.5)/110; a=i*2.39996; x,y=math.cos(a)*(1-z*z)**.5,math.sin(a)*(1-z*z)**.5
        if y<-.25 and z<.55 or z<-.75: continue
        d.append(ell(h+R@V(x*.44,y*.36+.07,z*.42+.05),(.078+.022*rg.random(),)*3))
    return smin([scalp(h,R)]+d,.016)
def tuft(h,R): return smin([ell(h+R@V(x,y,z),(r,r,r*1.25),R) for x,y,z,r in((-.15,.02,.27,.10),(-.02,-.03,.33,.115),(.12,.0,.30,.10),(.05,.08,.39,.075),(0,.15,.2,.18))],.03)
def oldh(h,R):
    d=[ell(h+R@V(s*x,y,z),(r,)*3) for s in(-1,1) for x,y,z,r in((.33,.06,.10,.085),(.35,.10,0,.08),(.30,.17,.02,.10),(.31,.13,.16,.07))]
    for i,x in enumerate(np.linspace(-.25,.25,7)): d.append(cap(h+R@V(x,-.22+.5*x*x,-.20+1.2*x*x),h+V(x*.45,-.27,-.58+.9*abs(x)),.07,.035))
    for s in(-1,1): d.append(cap(h+R@V(s*.03,-.335,-.105),h+R@V(s*.17,-.27,-.15),.04,.022)); d.append(cap(h+R@V(s*.05,-.31,.20),h+R@V(s*.20,-.265,.17),.032,.026))
    return smin(d,.014)
def oldx(h,R,hands,face,hip,chest):
    g=[tor(h+R@V(s*.115,-.325,.05),R,.088,.013) for s in(-1,1)]+[cap(h+R@V(-.03,-.335,.06),h+R@V(.03,-.335,.06),.012,.012)]
    k=hands[1]; c=V(k[0],k[1],0); cane=[cap(c+V(.03,-.05,.02),c+V(0,-.05,k[2]+.05),.032,.032),cap(c+V(0,-.05,k[2]+.05),c+V(-.14,-.05,k[2]+.07),.038,.036)]
    return [('gl',np.minimum.reduce(g),DARK,.0),('cane',smin(cane,.03),X1,.01)]
def sung(h,R,hands,face,hip,chest):
    L_=[ell(h+R@V(s*.165,-.34,.055),(.165,.035,.135),R) for s in(-1,1)]
    fr=[ell(h+R@V(s*.165,-.315,.055),(.205,.04,.172),R) for s in(-1,1)]+[cap(h+R@V(-.05,-.33,.10),h+R@V(.05,-.33,.10),.028,.028)]+[cap(h+R@V(s*.34,-.28,.09),h+R@V(s*.36,.05,.05),.024,.02) for s in(-1,1)]
    return [('lens',np.minimum.reduce(L_),DARK,0),('frame',smin(fr,.02),X1,.004)]
def zz(*a): return []
PH=dict(mouth=.9,brow=.25)
VARS=dict(
straight=dict(skin=(.80,.36,.20),short=(.30,.10,.42),hair=(.10,.035,.02),top=(.90,.62,.10),wall=(.10,.48,.46),s=(.12,.1,.1,.15),hairf=straight,words=[('straight',.55,.55,-1.42,.36)],pose=dict(hl=V(-.33,-.06,.5),hr=V(.55,-.25,1.35),br=.2,roll=.08,**PH)),
curly=dict(skin=(.80,.36,.20),short=(.30,.10,.42),hair=(.10,.035,.02),top=(.90,.62,.10),wall=(.10,.48,.46),s=(.12,.1,.1,.15),hairf=curly,words=[('curly',.72,.55,-1.42,.36)],pose=dict(hl=V(-.58,-.2,1.3),hr=V(.58,-.2,1.3),bl=.2,br=.2,roll=-.1,**PH)),
old=dict(skin=(.82,.34,.20),short=(.16,.10,.07),hair=(.72,.72,.70),top=(.16,.34,.16),wall=(.36,.26,.58),x1=(.30,.11,.04),s=(.35,.12,.12,.2),hairf=oldh,extra=oldx,words=[('old',.85,.5,-1.42,.36)],pose=dict(hip=V(0,.1,.55),lean=-.16,head=V(0,-.08,-.03),hl=V(-.34,.0,.6),hr=V(.46,-.35,.72),nod=.08,mouth=.5,brow=.5,bl=.12,br=.12)),
lazy=dict(skin=(.86,.27,.13),short=(.06,.16,.42),hair=(.16,.06,.04),top=(.88,.84,.72),wall=(.16,.36,.66),board=(.30,.05,.05),s=(.45,.1,.1,.2),hairf=tuft,hl=.018,fy=-.75,fx=.22,kz=-.02,words=[('lazy',.8,.55,-1.42,.36),('z',.3,1.62,1.55,0),('z',.42,1.9,1.78,0),('z',.55,2.2,2.06,0)],pose=dict(hip=V(0,.15,.2),lean=.06,head=V(.1,-.05,-.1),hl=V(-.52,-.1,.1),hr=V(.5,-.15,.1),roll=.42,nod=.15,mouth=.15,brow=.35,lid=1.,q=.9)),
sunglasses=dict(skin=(.86,.27,.13),short=(.75,.12,.10),hair=(.16,.06,.04),top=(.12,.45,.50),wall=(.88,.36,.34),x1=(.95,.55,.03),s=(.3,.15,.15,.25),hairf=tuft,hl=.018,extra=sung,words=[('I like',.5,.82,-1.42,.36),('big sunglasses',.255,.40,-1.42,.36)],pose=dict(hl=V(-.62,-.15,1.55),hr=V(.62,-.15,1.55),bl=.25,br=.25,roll=-.1,mouth=1,brow=1)))
VAR=VARS[NAME]
