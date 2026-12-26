"""Echo Cave kayıtları (Supertonic 2, ses 5). Kurulum docs/SOUND.md ve docs/FIVE_GAMES.md; scipy gerekir. python echo_record.py KAYIT_KLASORU"""
import os, json, re
import sys,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf, voicekit as v, sherpa_onnx as s
M=os.environ['VOICE_MODELS']+'/'; S=M+'sherpa-onnx-supertonic-tts-int8-2026-03-06/'
def tts(**k): return s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=2,**k)))
sup=tts(supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=S+'duration_predictor.int8.onnx',text_encoder=S+'text_encoder.int8.onnx',vector_estimator=S+'vector_estimator.int8.onnx',vocoder=S+'vocoder.int8.onnx',tts_json=S+'tts.json',unicode_indexer=S+'unicode_indexer.bin',voice_style=S+'voice.bin'))
def rs(a,r): n=int(len(a)*v.SR/r); return np.interp(np.arange(n)*r/v.SR,np.arange(len(a)),a).astype(np.float32) if r!=v.SR else np.asarray(a,np.float32)
def supert(sid,sp):
    def f(t):
        g=s.GenerationConfig(); g.sid=sid; g.speed=sp; g.num_steps=12; g.extra={'lang':'en'}
        o=sup.generate(t,g); import scipy.signal as q
        return q.resample_poly(np.array(o.samples),v.SR,o.sample_rate).astype(np.float32)
    return f
def koko(name):
    def f(t):
        v.VOICES['x']=name; return v.synth(t,'x',.88,v.LEADS[0] if len(t.split())<4 else '')
    return f
def pitch(a):
    r=[]
    for i in range(0,len(a)-1200,600):
        w=a[i:i+1200]
        if np.sqrt((w**2).mean())<.03: continue
        c=np.correlate(w,w,'full')[1199:]; k=60+c[60:400].argmax()
        if c[k]>.4*c[0]: r.append(v.SR/k)
    return float(np.median(r)) if r else 0
PAIRS=[p.replace('/',' ') for l in re.findall(r"list\('([^']+)'\)",open(os.path.dirname(os.path.abspath(__file__))+'/../../games/echo/rules.ts').read()) for p in l.split()]
LINES={'intro':'Hi! Listen, and fly into the right tunnel.','well1':'Great flying!','well2':'You got it!','well3':'Good ears!','oops':'Oops! Listen again.','end':'We did it! We are out of the cave!','turn0':'Red team, your turn!','turn1':'Blue team, your turn!','win0':'The red team wins!','win1':'The blue team wins!','draw':"It's a draw!"}
os.makedirs(sys.argv[1],exist_ok=True); rep={}
def go(key,text,word):
    if os.path.exists(f'{sys.argv[1]}/{key}.wav'): return
    best=(-9,None,'')
    for k,sp in enumerate([.9,.9,.85,.95,.85,.8,.9,1.,.8,.85]):
        a=v.tidy(supert(5,sp)(text)); h=v.heard(text,a) if word else v.hear(a); d=len(a)/v.SR
        sc=v.score(text,h)-(0 if v.onset(text,a) else .4)-(0 if (not word or .3<d<1.15) else .3)
        # tek sozcukte ortada bosluk = iki kez soylenmis
        if word:
            l=v.level(a)>.012; mid=l[8:-8]
            if len(mid) and (~mid).sum()>14: sc-=.3
        if sc>best[0]: best=(sc,a,h,k)
        if word and sc==1:
            rep.setdefault(key,[]).append(k)
        if sc==1: break
    sf.write(f'{sys.argv[1]}/{key}.wav',best[1],v.SR); print(key,round(best[0],2),'try',best[3]+1,best[2],round(len(best[1])/v.SR,2),flush=True)
for p in PAIRS:
    for w in p.split(): go(w,w.capitalize()+'.',True)
for k,t in LINES.items(): go(k,t,False)
