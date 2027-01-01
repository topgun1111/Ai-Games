import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,lfilter
R=32000;rng=np.random.default_rng(7);N=lambda d:int(R*d);T=lambda d:np.arange(N(d))/R
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,min(b,R*.49)],'band',fs=R,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=R,output='sos'),x)
def res(x,f,bw):
    r=np.exp(-np.pi*bw/R);return lfilter([1-r],[1,-2*r*np.cos(2*np.pi*f/R),r*r],x)
def pulses(f0,jit=.02,sh=6):
    n=len(f0);ph=np.cumsum(f0*(1+jit*lp(rng.standard_normal(n),60)*12)/R);p=ph%1;return np.exp(-p*sh)-np.mean(np.exp(-p*sh))
def env(n,a,r,c=1):
    e=np.ones(n);A,B=int(a*R),int(r*R);e[:A]=np.linspace(0,1,A)**c;e[-B:]*=np.linspace(1,0,B)**1.6;return e
def save(k,x,p=.8): x=x/np.max(np.abs(x))*p;sf.write(f'out/{k}.wav',x.astype('f4'),R)
def fade(x,d=.6):   # dikişsiz döngü
    n=N(d);w=np.linspace(0,1,n);y=x[n:].copy();y[-n:]=y[-n:]*np.sqrt(1-w)+x[:n]*np.sqrt(w);return y
# ördek: burundan gelen keskin kaynak, açılıp kapanan gaga
for k,(f,d,c) in enumerate(((235,.21,1),(205,.26,.94),(290,.16,1.12),(220,.19,1.03))):
    t=T(d);u=t/d;src=pulses(f*(1+.18*np.sin(np.pi*u)-.22*u),.03,9)+.18*rng.standard_normal(len(t));y=0
    for F,bw,g in((780*c,160,.7),(1280*c,170,1.3),(2450*c,260,.8),(3500*c,420,.3)): y=y+g*res(src,F,bw)*(1 if F<1000 else np.clip(np.sin(np.pi*np.minimum(1,u*1.15))**.6,0,1))
    save(f'duck{k}',np.tanh(2.2*y/np.max(np.abs(y)))*env(len(t),.012,.07),.75)
# timsah: çok kalın gürleme, sonunda tıslama
d=1.9;t=T(d);u=t/d;src=pulses(46+16*np.sin(np.pi*u)+3*np.sin(2*np.pi*5*t),.07,14);ro=pulses(23+6*np.sin(np.pi*u),.1,5)
y=sum(g*res(src*(1+.9*ro)+.10*rng.standard_normal(len(t)),F,bw) for F,bw,g in((130,60,.5),(300,90,1.6),(620,140,1.7),(1250,300,.9)));y=np.tanh(2.5*y/np.max(np.abs(y)))*env(len(t),.18,.6)
h=bp(rng.standard_normal(len(t)),1800,6500)*np.clip(u-.35,0,1)*np.sin(np.pi*u)*.22;save('croc',y+h,.9)
# çene: tahta gibi kapanış
t=T(.16);save('snap',res(rng.standard_normal(len(t))*np.exp(-t*260),900,90)*3+res(np.exp(-t*900),420,60)*9+rng.standard_normal(len(t))*np.exp(-t*420)*.25,.85)
# akan su: yüzlerce küçük kabarcık
def bubbles(d,rate,lo,hi):
    x=np.zeros(N(d+.3))
    for _ in range(int(d*rate)):
        f=np.exp(rng.uniform(np.log(lo),np.log(hi)));L=rng.uniform(.02,.09)*(600/f)**.3;t=T(L*2.2);i=rng.integers(0,N(d));x[i:i+len(t)]+=np.sin(2*np.pi*(f*t+f*rng.uniform(.5,2.4)*t*t))*np.exp(-t/L*4)*(1-np.exp(-t*900))*rng.uniform(.15,1)**2*(700/f)**.4
    return x[:N(d)]
save('river',fade(bubbles(8.6,95,380,2300)*.5+bp(rng.standard_normal(N(8.6)),350,1700)*.055+bp(rng.standard_normal(N(8.6)),1500,5000)*.018),.6)
# suya düşme: çarpma, oyuk, damlalar
d=1.5;t=T(d);x=bp(rng.standard_normal(len(t)),300,5200)*np.exp(-t*7)*(1-np.exp(-t*120))*.9;g=T(.22);b=np.sin(2*np.pi*(150*g+900*g*g))*np.exp(-g*11);x[N(.09):N(.09)+len(g)]+=b*.9
for _ in range(34): 
    i=N(rng.uniform(.18,1.25));f=rng.uniform(700,2600);q=T(.05);x[i:i+len(q)]+=np.sin(2*np.pi*(f*q+f*3*q*q))*np.exp(-q*90)*rng.uniform(.05,.3)*(1.4-i/R)
save('splash',x*env(len(t),.003,.3),.85)
# kurbağa: vrak vrak
def croak(d,f,am): t=T(d);return sum(g*res(pulses(f+30*t/d,.03,8)*(.5+.5*np.sign(np.sin(2*np.pi*am*t))),F,90) for F,g in((620,1),(1350,.9),(2500,.35)))*env(len(t),.02,.05)
a=croak(.2,125,42);b=croak(.3,150,52);save('frog',np.concatenate([a/np.max(abs(a)),np.zeros(N(.05)),b/np.max(abs(b)),np.zeros(N(.22)),a/np.max(abs(a))*.8,np.zeros(N(.05)),b/np.max(abs(b))*.8]),.75)
# arılar: dört ayrı arı, yaklaşıp uzaklaşır
d=3.6;t=T(d);y=0
for f,w,p in((205,.7,0),(228,1.1,2),(247,.9,4),(191,1.3,1)): y=y+lp(pulses(f*(1+.06*np.sin(2*np.pi*w*t+p)+.02*np.sin(2*np.pi*6.5*t+p)),.02,4),3200)*(.45+.55*np.sin(2*np.pi*w*.8*t+p)**2)
save('bees',bp(y,150,3600)*env(len(t),.3,.7),.55)
# fare: cik
def sq(d,f0,f1): t=T(d);f=f0+(f1-f0)*np.sin(np.pi*t/d);p=2*np.pi*np.cumsum(f)/R;return (np.sin(p)+.3*np.sin(2*p)+.05*rng.standard_normal(len(t)))*env(len(t),.008,.04)
save('eek',np.concatenate([sq(.1,1700,2700),np.zeros(N(.04)),sq(.16,1900,3100)]),.4);save('hee',np.concatenate([np.concatenate([sq(.07,1500+i*120,2100+i*150),np.zeros(N(.035))]) for i in range(4)]),.35)
# ısırık, adım, tahta adım, kapı, kâğıt
def grains(d,n,lo,hi,sp):
    x=np.zeros(N(d+.1))
    for _ in range(n): i=N(rng.uniform(0,1)**sp*d);q=T(.02);x[i:i+len(q)]+=bp(rng.standard_normal(len(q)),lo,hi)*np.exp(-q*rng.uniform(150,500))*rng.uniform(.2,1)
    return x
save('crunch',grains(.16,42,700,6500,1.7),.75);save('step',grains(.07,10,500,4200,1.4),.3)
for k,f in enumerate((210,245)): t=T(.14);save(f'plank{k}',res(np.exp(-t*600),f,45)*6+res(np.exp(-t*900),f*2.7,80)*3+.06*rng.standard_normal(len(t))*np.exp(-t*200),.6)
d=.75;t=T(d);u=t/d;save('creak',sum(g*res(pulses(38+95*u+20*np.sin(9*u),.12,20),F,b) for F,b,g in((640,70,1),(1180,90,.9),(2250,160,.5)))*env(len(t),.06,.12),.45)
def rustle(d,pk): t=T(d);a=lp(np.abs(rng.standard_normal(len(t))),45);a=(a/a.max())**2.2;return bp(rng.standard_normal(len(t)),1100,8500)*(a+.12)*np.exp(-((t/d-pk)/.33)**2)
save('paper',rustle(.34,.35),.45);save('turn',np.concatenate([rustle(.95,.45)])+np.pad(grains(.05,8,300,3000,1)*.7,(N(.8),0))[:N(.95)],.6)
# çalı, dal
t=T(.5);save('leaves',rustle(.5,.3),.4)
