exec(open('sounds1.py').read().split("# çalı, dal")[0]);save('leaves',rustle(.5,.3),.4)
def sil(d): return np.zeros(N(d))
def nz(d): return rng.standard_normal(N(d))
# döngüler
d=8.6;save('a-rain',fade(bp(nz(d),900,9000)*.5*(1+.15*lp(nz(d),2)*30)+grains(d,1500,1500,9000,1)[:N(d)]*.9+bp(nz(d),200,700)*.25),.55)
w=nz(d);t=T(d);y=0
for f,a,p in((320,.23,0),(520,.35,2),(780,.47,4)): y=y+res(w,f*(1),60)*(.35+.65*np.sin(2*np.pi*a*t+p)**2)*(500/f)
save('a-wind',fade(y),.55)
save('a-deep',fade(lp(nz(d),220)*1.2+bubbles(d,7,260,900)*.35),.5)
# gece: cırcır böcekleri
x=sil(d)
for f,per,off,g in((4300,.62,0,.5),(4750,.83,.3,.35),(3900,1.07,.55,.3)):
    s=off
    while s<d-.3:
        for k in range(3): q=T(.035);i=N(s+k*.055);x[i:i+len(q)]+=np.sin(2*np.pi*f*q)*np.sin(np.pi*q/.035)*g
        s+=per
save('a-night',fade(x*.6+lp(nz(d),300)*.15),.3)
# hayvanlar
d=1.1;t=T(d);u=t/d;s=pulses(85+45*np.sin(np.pi*u),.08,10);y=sum(g*res(s+.12*nz(d),F,b) for F,b,g in((280,80,1.3),(600,120,1.3),(1100,220,.7)));save('growl',np.tanh(2.4*y/abs(y).max())*env(len(t),.08,.4),.85)
d=1.5;t=T(d);u=t/d;s=pulses(38+8*u,.1,8)*(np.sin(np.pi*np.clip(u/.55,0,1))**1.5);h=bp(nz(d),700,2600)*np.sin(np.pi*np.clip((u-.58)/.4,0,1))**2*.1;y=sum(res(s,F,b)*g for F,b,g in((240,60,1),(700,150,.8)));save('snore',y/abs(y).max()+h,.6)
def hoot(d,f): t=T(d);f=f*(1+.05*np.sin(np.pi*t/d));p=2*np.pi*np.cumsum(f)/R;return (np.sin(p)+.18*np.sin(2*p)+.03*nz(d))*env(len(t),.05,.12)
save('hoot',np.concatenate([hoot(.22,390),sil(.1),hoot(.5,370)]),.7)
def woof(k=1): d=.2;t=T(d);u=t/d;s=pulses((190+130*np.sin(np.pi*u))*k,.05,7)+.35*nz(d);y=sum(g*res(s,F*k,b) for F,b,g in((520,120,1.2),(1050,170,1.2),(2300,350,.5)));return np.tanh(2.6*y/abs(y).max())*env(len(t),.012,.1)
save('woof',np.concatenate([woof(),sil(.14),woof(1.06)]),.8)
d=.8;t=T(d);u=t/d;f=520+260*np.sin(np.pi*u**.7);s=pulses(f,.015,7);o=np.sin(np.pi*u)**.6;y=res(s,900,150)+1.1*o*res(s,1500,180)+.5*res(s,2900,300);save('meow',y*env(len(t),.07,.28),.65)
save('tweet',np.concatenate([np.concatenate([sq(.07,2600+300*i,3900),sil(.04)]) for i in range(4)]),.4)
d=.7;x=sil(d)
for i in range(6): k=bp(nz(.07),250,1500)*np.sin(np.pi*T(.07)/.07)**2;a=N(i*.1);x[a:a+len(k)]+=k
save('flap',x,.5)
d=.9;t=T(d);save('hiss',bp(nz(d),3000,11000)*env(len(t),.12,.4)*(1+.4*np.sin(2*np.pi*23*t)),.35)
# burun çekme, hapşırık, kahkaha
d=.6;t=T(d);save('snort',bp(nz(d),700,3800)*(t/d)**1.4*env(len(t),.05,.03)+.25*res(pulses(130+120*t/d,.05,8),700,120),.5)
d=.65;t=T(d);u=t/d;y=bp(nz(d),900,8000)*np.exp(-np.maximum(0,u-.06)*6)*np.minimum(1,u/.05)+1.3*(lambda s:res(s,650,110)+res(s,1300,160))(pulses(330-190*u,.03,7))*np.exp(-u*7);save('sneeze',y,.85)
def ha(d,f): t=T(d);u=t/d;s=pulses(f*(1-.2*u),.03,7)+.25*nz(d);return (1.2*res(s,720,110)+res(s,1180,150)+.4*res(s,2600,260))*env(len(t),.02,.1)
save('ha',np.concatenate([ha(.13,215),sil(.05),ha(.13,200)]),.75)
# eşyalar
def bell(d,f): t=T(d);return sum(a*np.sin(2*np.pi*f*r*t+i)*np.exp(-t*k) for i,(r,a,k) in enumerate(((1,1,2.2),(2.01,.7,3),(2.76,.55,4.2),(5.4,.35,7),(8.9,.2,12))))*env(len(t),.002,.2)
save('bell',bell(1.4,780),.7)
d=.45;t=T(d);f=170+420*np.exp(-t*7)*(1+.4*np.sin(2*np.pi*17*t));save('boing',(lambda p:np.sin(p)+.35*np.sin(2*p)+.15*np.sin(3*p))(2*np.pi*np.cumsum(f)/R)*np.exp(-t*5)*env(len(t),.004,.1),.65)
d=1.1;t=T(d);u=t/d;save('pfff',bp(nz(d),700,7000)*env(len(t),.03,.5)+.35*res(pulses(95-45*u+15*np.sin(60*u),.12,6),900,200)*env(len(t),.05,.5),.55)
d=1.6;t=T(d);save('spout',(bp(nz(d),500,6500)+.5*bp(nz(d),150,600))*env(len(t),.07,.8)+bubbles(d,50,500,2000)*.25,.75)
d=.6;t=T(d);g=(np.sin(2*np.pi*31*t)>.1)*1.;save('zap',(np.sign(np.sin(2*np.pi*118*t))*.4+bp(nz(d),2000,9000)*1.2)*g*env(len(t),.005,.2),.5)
save('dig',grains(.3,90,500,5200,1.3)+np.pad(bp(nz(.25),300,2200)*np.hanning(N(.25))*.6,(0,N(.15)))[:N(.4)],.6)
x=sil(1.7)
for i,f in enumerate((1047,1319,1568,2093,2637,3136,4186)): b=bell(.9,f)*.5;a=N(i*.085);x[a:a+len(b)]+=b[:len(x)-a]
save('magic',x,.5)
d=.5;t=T(d);save('match',bp(nz(d),1500,9000)*np.exp(-t*7)*np.minimum(1,t/.03)+lp(nz(d),400)*.6*np.minimum(1,t/.15)*env(len(t),.01,.25),.5)
save('lock',np.concatenate([grains(.05,10,1200,7000,1),sil(.06),res(np.exp(-T(.2)*700),1700,60)*5+res(np.exp(-T(.2)*700),620,60)*5]),.65)
d=1.5;t=T(d);save('wave',bp(nz(d),250,3200)*np.sin(np.pi*(t/d)**.7)**2,.5)
d=2.4;t=T(d);u=t/d;save('spin',bp(nz(d),300,1800)*(.5+.5*np.sin(2*np.pi*(2.2*t+1.1*t*t)))*env(len(t),.3,.3),.6)
