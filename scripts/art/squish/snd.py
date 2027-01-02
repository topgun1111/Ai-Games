# Sentez hamur sesleri (kare/12 sn'ye hizalı)
import numpy as np
from scipy.signal import butter,lfilter
from scipy.io import wavfile
R=44100; T=np.zeros(int(R*8.6)); rng=np.random.default_rng(3)
def add(f,x,g): i=int(f/12*R); n=min(len(x),len(T)-i); T[i:i+n]+=x[:n]*g
def bp(x,a,b): B,A=butter(2,[a/(R/2),b/(R/2)],'band'); return lfilter(B,A,x)
def squish(d,lo,hi):
    t=np.arange(int(R*d))/R; n=rng.standard_normal(len(t)); gate=np.clip(np.convolve(np.abs(rng.standard_normal(len(t)))>3.0,np.hanning(500),'same'),0,1)
    x=bp(n,lo,hi)*(.25+gate)*np.sin(np.pi*t/d)**.7; return x/np.abs(x).max()
def gliss(d,a,b,dec=6):
    t=np.arange(int(R*d))/R; f=a*(b/a)**(t/d); x=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-dec*t/d)*np.minimum(t/.004,1); return x
def thud(d=.35,f=70): return gliss(d,f*2,f,7)+.25*bp(rng.standard_normal(int(R*d)),100,900)*np.exp(-np.arange(int(R*d))/R*40)
def clink(f0): 
    t=np.arange(int(R*.5))/R; return sum(np.sin(2*np.pi*f0*m*t)*np.exp(-t*(9+5*i)) for i,m in enumerate((1,2.76,5.4)))/3
add(4,gliss(.6,330,210,2.5),.16)
add(13,clink(900),.18)
for f in range(18,27,2): add(f,squish(.14,300,1400),.25); add(f,clink(700+rng.integers(0,80)),.07)
add(27,thud(),.4); add(29,gliss(.5,290,150,2.5),.2)
add(35,squish(.42,200,1800),.7); add(38,thud(.3,60),.5)
add(41,squish(.35,300,2400),.55)
for f,a in((42,180),(46,230),(50,290),(54,350)): add(f,gliss(.22,a,a*2.3,4),.4); add(f,squish(.2,400,2600),.35)
for i in range(6): add(43.5+2*i,gliss(.07,500+70*i,900+90*i,4),.22)
add(59,squish(.3,250,1500),.35); add(70,clink(820),.25)
add(74,gliss(.35,160,640,2),.25)
for i,n in enumerate((523,659,784,1047)): 
    t=np.arange(int(R*.9))/R; add(77+i*1.3,np.sin(2*np.pi*n*t+1.5*np.sin(2*np.pi*n*3.9*t)*np.exp(-t*30))*np.exp(-t*5),.2)
add(78,thud(.3,80),.3)
T=np.tanh(T*1.3); wavfile.write('s.wav',R,(T/np.abs(T).max()*.85*32767).astype('int16'))
