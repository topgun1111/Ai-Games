# Squish! deneme klibi: weak -> strong (hamur stop motion)
import bpy, numpy as np, sys, math, os
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
FR=eval(sys.argv[1]); PCT=int(sys.argv[2]); SPP=int(sys.argv[3]); OUT=sys.argv[4]
V=lambda *a:np.array(a,float)
def ease(t): t=min(max(t,0),1); return t*t*(3-2*t)
def pop(t): # taşmalı şişme
    t=min(max(t,0),1); return 0 if t==0 else 1+ (-math.cos(t*math.pi*2.5))*math.exp(-4*t)*(1-t) if t>0.05 else t
L=lambda a,b,t:a+(b-a)*t
# ---- poz anahtarları: kare, hip, gövde eğimi(y), baş(dx,dy,dz), sol el, sağ el, baş eğim(x), yan, ağız, kaş, ezme
def P(f,hip=V(0,0,.62),lean=0.,head=V(0,-.04,.0),hl=V(-.27,-.06,.46),hr=V(.27,-.06,.46),nod=0.,roll=0.,mouth=-.7,brow=.8,q=1.,bar=0.,bl=.07,br=.07,lid=0.):
    return dict(f=f,hip=hip,lean=lean,head=head,hl=hl,hr=hr,nod=nod,roll=roll,mouth=mouth,brow=brow,q=q,bar=bar,bl=bl,br=br,lid=lid)
g=lambda s,z:V(s*.34,-.55,z)
K=[P(0,nod=.1),P(5,nod=.35,roll=.12,hip=V(0,0,.6)),P(9,nod=.3,roll=-.05),
 P(14,hip=V(0,.12,.5),lean=-.34,head=V(0,-.1,-.05),hl=g(-1,.36),hr=g(1,.36),nod=.1,mouth=-.3),
 P(18,hip=V(0,.2,.5),lean=-.28,head=V(0,-.05,0),hl=g(-1,.37),hr=g(1,.37),nod=-.2,mouth=-1,brow=-.5,lid=.8),
 P(26,hip=V(0,.26,.52),lean=-.25,head=V(0,-.03,.02),hl=g(-1,.38),hr=g(1,.38),nod=-.35,mouth=-1,brow=-.8,lid=1),
 P(29,hip=V(0,.05,.56),lean=-.1,nod=.45,mouth=-.9,brow=1,q=.95),
 P(33,nod=.4,roll=.1,mouth=-.9,brow=1),
 P(35,hip=V(0,0,.64),nod=-.1,q=1.1,mouth=0,brow=1),
 P(39,q=.5,nod=0,mouth=0,brow=0,hl=V(-.36,-.12,.5),hr=V(.36,-.12,.5),lid=1),
 P(41,q=.47,nod=0,mouth=.1,brow=0,hl=V(-.36,-.12,.5),hr=V(.36,-.12,.5),lid=1),
 P(45,q=1.1,hip=V(0,0,.66),mouth=.2,brow=.6,hl=V(-.5,-.1,.6),hr=V(.5,-.1,.6)),
 P(48,hl=V(-.72,-.15,.85),hr=V(.55,-.1,.55),roll=-.2,mouth=.4,brow=.6,bl=.25),
 P(52,hl=V(-.72,-.15,.85),hr=V(.72,-.15,.85),roll=.2,mouth=.6,brow=.6,bl=.25,br=.25),
 P(56,hip=V(0,0,.68),hl=V(-.72,-.15,.8),hr=V(.72,-.15,.8),mouth=.7,brow=.3,bl=.25,br=.25),
 P(60,hip=V(0,0,.68),hl=V(-.62,-.12,1.62),hr=V(.62,-.12,1.62),mouth=1,brow=.2,bl=.42,br=.42,roll=-.18),
 P(64,hip=V(0,0,.68),hl=V(-.6,-.12,1.66),hr=V(.6,-.12,1.66),mouth=1,brow=.2,bl=.45,br=.45,roll=.18),
 P(69,hip=V(0,.15,.52),lean=-.3,head=V(0,-.1,-.05),hl=V(-.5,-.55,.36),hr=V(.5,-.55,.36),nod=.15,mouth=.5,brow=-.5,bl=.2,br=.2),
 P(71,hip=V(0,.15,.48),lean=-.3,head=V(0,-.1,-.05),hl=V(-.5,-.55,.34),hr=V(.5,-.55,.34),nod=.15,mouth=.4,brow=-.6,q=.95,bl=.2,br=.2),
 P(74,hip=V(0,.05,.66),lean=-.05,hl=V(-.52,-.5,1.25),hr=V(.52,-.5,1.25),bar=1,mouth=.8,brow=0,bl=.25,br=.25,q=1.04),
 P(77,hip=V(0,0,.72),hl=V(-.6,-.12,2.4),hr=V(.6,-.12,2.4),bar=1,mouth=1,brow=.3,bl=.24,br=.24,q=1.05),
 P(79,hip=V(0,0,.62),hl=V(-.6,-.12,2.2),hr=V(.6,-.12,2.2),bar=1,mouth=1,brow=.3,bl=.3,br=.3,q=.95),
 P(81,hip=V(0,0,.68),hl=V(-.6,-.12,2.3),hr=V(.6,-.12,2.3),bar=1,mouth=1,brow=.3,bl=.27,br=.27),
 P(88,hip=V(.03,0,.68),hl=V(-.58,-.12,2.34),hr=V(.62,-.12,2.26),bar=1,mouth=1,brow=.3,bl=.27,br=.27,roll=.12),
 P(95,hip=V(-.03,0,.68),hl=V(-.62,-.12,2.26),hr=V(.58,-.12,2.34),bar=1,mouth=1,brow=.3,bl=.27,br=.27,roll=-.12)]
def pose(f):
    for a,b in zip(K,K[1:]):
        if a['f']<=f<=b['f']:
            t=ease((f-a['f'])/(b['f']-a['f'])); p={k:L(a[k],b[k],t) for k in a}
            p['bar']=1 if f>=71 else 0
            return p
    return dict(K[-1])
# ---- SDF yardımcıları
H=.02
ax=np.arange(-1.15,1.15,H),np.arange(-.95,.65,H),np.arange(-.06,2.75,H)
G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
def cap(a,b,r1,r2):
    ba=(b-a).astype(np.float32); pa=G-a.astype(np.float32)
    h=np.clip(pa@ba/(ba@ba+1e-9),0,1)
    return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
def ell(c,r,M=None):
    p=G-c.astype(np.float32)
    if M is not None: p=p@M.astype(np.float32)
    r=np.array(r,np.float32); k=np.linalg.norm(p/r,axis=-1); return (k-1)*r.min()
def smin(ds,k):
    d=ds[0]
    for e in ds[1:]:
        h=np.clip(.5+.5*(e-d)/k,0,1); d=e+(d-e)*h-k*h*(1-h)
    return d
def setmesh(name,d,q,f,mat,lump=.012):
    rng=np.random.default_rng(f*7+len(name))
    n=gaussian_filter(rng.standard_normal(d.shape).astype(np.float32),5,mode='wrap'); n/=n.std()
    rb=np.random.default_rng(5); m=gaussian_filter(rb.standard_normal(d.shape).astype(np.float32),4,mode='wrap'); m/=m.std()
    d=d+lump*(.35*n+.65*m)*.6
    v,t,_,_=marching_cubes(d,0,spacing=(H,)*3); v+=[a[0] for a in ax]
    v[:,2]=np.maximum(v[:,2],.0)
    v=sq(v,q)
    put(name,v,t[:,::-1],mat)
def sq(v,q): v=np.array(v,float); s=q**-.5; return v*[s,s,q]
def put(name,v,t,mat):
    o=bpy.data.objects.get(name); me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],t.tolist()); me.shade_smooth()
    if o is None:
        o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.location=CH
    else: old=o.data; o.data=me; bpy.data.meshes.remove(old)
    me.materials.append(mat)
def rot(nod,roll):
    c,s=math.cos(nod),math.sin(nod); X=np.array([[1,0,0],[0,c,-s],[0,s,c]])
    c,s=math.cos(roll),math.sin(roll); return np.array([[c,0,s],[0,1,0],[-s,0,c]])@X
CH=(1.02,0,0)
# ---- sahne
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def clay(name,col,rough=.55,bump=.35,sss=.12):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; K_=m.node_tree.links; b=N['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.06,.03,.02); b.inputs['Subsurface Scale'].default_value=.5
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.name='boil'; K_.new(tc.outputs['Object'],mp.inputs[0])
    # parmak izi: bükülmüş halkalar, sadece bazı bölgelerde
    w=N.new('ShaderNodeTexWave'); w.wave_type='RINGS'; w.inputs['Scale'].default_value=11; w.inputs['Distortion'].default_value=5; w.inputs['Detail'].default_value=1; w.inputs['Detail Scale'].default_value=.7
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=4.5; r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.52; r.color_ramp.elements[1].position=.62
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=14; n2.inputs['Detail'].default_value=5
    ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.35
    for x in (w,n,n2): K_.new(mp.outputs[0],x.inputs['Vector'])
    K_.new(n.outputs[0],r.inputs[0]); K_.new(w.outputs['Fac'],mu.inputs[0]); K_.new(r.outputs[0],mu.inputs[1])
    K_.new(mu.outputs[0],ad.inputs[0]); K_.new(n2.outputs[0],ad.inputs[2])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03
    K_.new(ad.outputs[0],bp.inputs['Height']); K_.new(bp.outputs[0],b.inputs['Normal'])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; c=np.array(col); mx.inputs['A'].default_value=(*(c*.82),1); mx.inputs['B'].default_value=(*np.minimum(c*1.12,1),1)
    K_.new(n2.outputs[0],mx.inputs['Factor']); K_.new(mx.outputs['Result'],b.inputs['Base Color'])
    return m
SKIN=clay('skin',(.86,.27,.13)); SHORT=clay('short',(.06,.16,.42)); HAIR=clay('hair',(.16,.06,.04)); DARK=clay('dark',(.012,.012,.016),.18,.03,0)
MOU=clay('mouth',(.22,.02,.03),.5,.1); WHITE=clay('white',(.9,.87,.8),.4,.1); STEEL=clay('steel',(.30,.33,.37),.45,.3,0); PLATE=clay('plate',(.10,.42,.38)); WEAKM=clay('wm',(.42,.62,.88)); TOP=clay('top',(.88,.84,.72)); BOARD=clay('board',(.035,.07,.17)); STRM=clay('sm',(.95,.50,.05))
TABLE=clay('table',(.52,.30,.15),.7,.12,0); WALL=clay('wall',(.90,.50,.10),.9,.12,0)
me=bpy.data.meshes.new('bg'); vs=[];fs=[]
prof=[(-9,0),(2,0)]+[(2+1.2*math.sin(a),1.2-1.2*math.cos(a)) for a in np.linspace(0,math.pi/2,12)]+[(3.2,9)]
for y,z in prof: vs+=[(-12,y,z),(12,y,z)]
for i in range(len(prof)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
me.from_pydata(vs,[],fs); me.shade_smooth(); me.materials.append(WALL); o=bpy.data.objects.new('bg',me); S.collection.objects.link(o)
def area(loc,tgt,e,s,c):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc
    from mathutils import Vector; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return l
KEY=area((-3.2,-4,5),(0.3,0,.9),420,1.3,(1,.9,.76)); area((4.5,-4,2.5),(.5,0,1),90,3,(.7,.82,1)); area((2.5,1.6,4.5),(1,0,1.3),130,1,(1,.95,.9))
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.9,.85,.8,1); W.node_tree.nodes['Background'].inputs[1].default_value=.2
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); cam.location=(-.05,-8.2,1.9); cd.lens=53
from mathutils import Vector, Matrix
cam.rotation_euler=(Vector((-.05,0,1.27))-cam.location).to_track_quat('-Z','Y').to_euler(); cd.dof.use_dof=True; cd.dof.focus_distance=8.1; cd.dof.aperture_fstop=1.6
S.camera=cam
# halter
bar=bpy.data.objects.new('bar',None); S.collection.objects.link(bar)
def cyl(x,r,d,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=d,location=(x,0,0),rotation=(0,math.pi/2,0)); o=bpy.context.object; o.parent=bar
    m=o.modifiers.new('b','BEVEL'); m.width=min(d,r)*.38; m.segments=4; bpy.ops.object.shade_smooth(); o.data.materials.append(mat)
cyl(0,.042,1.75,STEEL)
for s in(-1,1): cyl(s*.70,.30,.13,PLATE); cyl(s*.83,.21,.11,STRM)
# kelime harfleri
FONT=None
for p in ('fonts/Fredoka.ttf',):
    if os.path.exists(p): FONT=bpy.data.fonts.load(os.path.abspath(p))
def word(txt,mat,size,x0):
    os_=[]; x=0
    for ch in txt:
        c=bpy.data.curves.new(ch,'FONT'); c.body=ch; c.size=size; c.extrude=.07; c.bevel_depth=.022; c.bevel_resolution=5; c.offset=-.004
        if FONT: c.font=FONT
        o=bpy.data.objects.new(ch,c); S.collection.objects.link(o); c.materials.append(mat); bpy.context.view_layer.update()
        bb=[Vector(b) for b in o.bound_box]; a,b=min(v.x for v in bb),max(v.x for v in bb); lo=min(v.y for v in bb)
        os_.append([o,x-a,b-a,max(0,-.02)+ (0 if ch!='g' else -lo*0)]); x+=b-a+.03
    for e in os_: e.append(x0-x/2+e[1]); 
    return os_
WK=word('weak',WEAKM,.74,-1.42); ST=word('strong',STRM,.66,-1.42)
bpy.ops.mesh.primitive_cube_add(size=1,location=(-1.42,.50,.72)); o=bpy.context.object; o.scale=(2.45,.14,1.25); bpy.ops.object.transform_apply(location=False,scale=True)
m=o.modifiers.new('b','BEVEL'); m.width=.069; m.segments=6; m=o.modifiers.new('s','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=m.render_levels=4
tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=.35; m=o.modifiers.new('d','DISPLACE'); m.texture=tx; m.strength=.07; bpy.ops.object.shade_smooth(); o.data.materials.append(BOARD); o.rotation_euler=(-.03,0,.03)
def words(f):
    rng=np.random.default_rng(f)
    for i,(o,_,w,_,x) in enumerate(WK):
        t=ease((f-35-i*.8)/4) if f>35 else 0; o.hide_render=t>=1
        j=rng.normal(0,.012,3); droop=.06*math.sin(f*.35+i)
        o.matrix_world=Matrix.Translation((x+j[0],.36,.50-.34*t))@Matrix.Rotation(math.radians(88),4,'X')@Matrix.Rotation(-.07+droop*.5+j[1],4,'Z')@Matrix.Diagonal((1+.3*t,max(.04,1-t),1,1))
    for i,(o,_,w,_,x) in enumerate(ST):
        t=(f-43-i*2)/6; o.hide_render=t<=0
        s=max(.05,pop(t)); j=rng.normal(0,.008,3); hop=.06*max(0,math.sin((f-80-i*1.3)*1.0)) if 80+i*1.3<f<84+i*1.3 else 0
        o.matrix_world=Matrix.Translation((x+j[0],.36,.55+hop))@Matrix.Rotation(math.radians(88),4,'X')@Matrix.Rotation(j[1],4,'Z')@Matrix.Diagonal((1+.3*(1-s),s,1,1))
def frame(f):
    p=pose(f); rng=np.random.default_rng(f+99); jit=lambda a:rng.normal(0,a,3)
    sT,sl,sr,sg=pop((f-41)/5),pop((f-45)/5),pop((f-49)/5),pop((f-53)/5)
    shake=(.016 if 17<=f<=27 else .006 if f>77 else .002)
    hip=p['hip']+jit(shake*.5); R=rot(p['nod'],p['roll'])
    chest=hip+V(0,p['lean'],L(.34,.43,sT)+p['lean']*.35)
    head=chest+V(0,-.02,L(.44,.56,sT))+p['head']+jit(shake)
    body=[]; 
    body.append(ell(hip,(L(.13,.24,sT),L(.11,.2,sT),L(.15,.2,sg))))
    body.append(cap(hip,chest,L(.095,.19,sT),L(.10,.24,sT)))
    body.append(ell(chest,(L(.14,.41,sT),L(.11,.25,sT),L(.13,.27,sT))))
    body.append(cap(chest,head,L(.06,.15,sT),L(.06,.15,sT)))
    hands={}
    parts=[smin(body,.09)]
    for s,h,st,b in((-1,p['hl'],sl,p['bl']),(1,p['hr'],sr,p['br'])):
        h=h+jit(shake); hands[s]=h
        sh=chest+V(s*L(.17,.43,max(sT*.6,0)+.4*st),0,L(.07,.12,sT)); mid=(sh+h)/2
        out=V(s*1,.15,-.35 if h[2]>1.3 else .1); el=mid+out/np.linalg.norm(out)*b*L(.8,1.05,st)
        arm=smin([cap(sh,el,L(.036,.15,st),L(.032,.10,st)),ell((sh*.5+el*.5),(L(.03,.17,st),)*3),cap(el,h,L(.032,.13,st),L(.03,.085,st)),ell(sh,(L(.042,.19,st),)*3)],.05)
        hr=L(.08,.14,st); hand=smin([ell(h,(hr,hr*.9,hr)),cap(h,h+V(-s*hr*1.0,-hr*.5,hr*.5),hr*.42,hr*.38)],.03)
        parts.append(smin([arm,hand],.04))
        ft=V(s*L(.13,.24,sg),-.0,.07); kn=(ft+hip)/2+V(s*.05,-.09-(.62-hip[2])*.5,0)
        hipj=hip+V(s*L(.08,.13,sg),0,-.05)
        parts.append(smin([cap(hipj,kn,L(.048,.17,sg),L(.042,.12,sg)),cap(kn,ft,L(.042,.13,sg),L(.038,.085,sg)),ell(ft+V(0,-.07,.0),(L(.10,.13,sg),L(.16,.2,sg),L(.085,.1,sg)))],.05))
        if s<0: lg=[(hipj,kn)]
        else: lg.append((hipj,kn))
    d=smin(parts,.045)
    hd=smin([ell(head,(.335,.30,.32),R),ell(head+R@V(-.33,0,-.02),(.07,.05,.08),R),ell(head+R@V(.33,0,-.02),(.07,.05,.08),R),ell(head+R@V(0,-.31,-.03),(.065,.07,.06),R)],.03)
    setmesh('body',smin([d,hd],.04),p['q'],f,SKIN)
    core=smin([smin(body[:3],.09)]+[x for i,x in enumerate(parts[1:]) if i%2==1],.045); tor=smin(body[:3],.09)
    sh=[ell(hip+V(0,0,-.0),(L(.175,.265,sT),L(.155,.225,sT),L(.12,.16,sg)))]
    for a,b in lg: sh.append(cap(a,a*.45+b*.55,L(.095,.195,sg),L(.10,.185,sg)))
    setmesh('short',np.maximum(core-.026,smin(sh,.04)-.045),p['q'],f,SHORT,.004)
    # atlet: gövde yüzeyinin biraz dışı, kol ve boyun oyuklu
    X_=np.abs(G[...,0]-chest[0]); sw=L(.17,.43,max(sT*.6,0)+.4*(sl+sr)/2)
    neck=ell(chest+V(0,-.05,L(.17,.27,sT)),(L(.09,.17,sT),.5,L(.11,.17,sT)))
    top=np.maximum.reduce([tor-.02-.02*(G[...,2]<-9),X_-sw*.80-.02,-neck,(hip[2]-.03)-G[...,2],G[...,2]-(chest[2]+L(.16,.27,sT))])
    setmesh('top',top,p['q'],f,TOP,.004)
    hr=[ell(head+R@V(x,y,z),(r,r,r*1.25),R) for x,y,z,r in((-.15,.02,.27,.10),(-.02,-.03,.33,.115),(.12,.0,.30,.10),(.05,.08,.39,.075),(0,.15,.2,.18))]
    setmesh('hair',smin(hr,.03),p['q'],f,HAIR,.018)
    # yüz
    def face(u,v,out=0): # başın yüzeyinde nokta
        y=-.30*math.sqrt(max(0,1-(u/.335)**2-(v/.32)**2)); return head+R@V(u,y-out,v)
    ey=[];wt=[]
    for s in(-1,1):
        ey.append(ell(face(s*.115,.055,-.005),(.043,.03,L(.056,.012,p['lid'])),R))
        if p['lid']<.5: wt.append(ell(face(s*.115+.014-.0,.078,.026),(.0165,)*3,R))
        b=p['brow']; ey_=[face(s*.055,.155+.035*b,.008),face(s*.185,.155-.035*b,.008)]
        hr2=cap(*ey_,.02,.017); ey.append(hr2)
    setmesh('eyes',np.minimum.reduce(ey),p['q'],f,DARK,.003)
    o=bpy.data.objects.get('glint')
    setmesh('glint',np.minimum.reduce(wt) if wt else ell(head+V(0,.1,0),(.03,)*3),p['q'],f,WHITE,0)
    m=p['mouth']; w=L(.06,.125,abs(m)) ; pts=[face(u*w,-.135+ m*.05*(u*u-.5),.0) for u in np.linspace(-1,1,7)]
    setmesh('mouth',np.minimum.reduce([cap(a,b,.019,.019) for a,b in zip(pts,pts[1:])]),p['q'],f,MOU,.003)
    # halter konumu
    if p['bar']: a,b=sq([hands[-1],hands[1]],p['q'])
    else:
        t=.05*abs(math.sin(f*1.9)) if 18<=f<=26 else 0; a,b=V(-.5,-.55,.305+t),V(.5,-.55,.305)
        if f>=27: a,b=V(-.5,-.55,.305),V(.5,-.55,.305)
    c=(a+b)/2; bar.location=Vector(c)+Vector(CH); bar.rotation_euler=(rng.normal(0,.03),-math.atan2(b[2]-a[2],b[0]-a[0]),0)
    words(f)
    for m_ in (SKIN,SHORT,HAIR,WEAKM,STRM): m_.node_tree.nodes['boil'].inputs['Location'].default_value=rng.normal(0,.05,3)
    KEY.energy=420*(1+rng.normal(0,.012))
S.render.engine='CYCLES'; C=S.cycles; C.device='CPU'; C.samples=SPP; C.use_adaptive_sampling=True; C.adaptive_threshold=.05; C.use_denoising=True; C.max_bounces=3; S.render.use_persistent_data=False
S.render.resolution_x=1280; S.render.resolution_y=720; S.render.resolution_percentage=PCT; S.view_settings.view_transform='Khronos PBR Neutral'; S.view_settings.exposure=-.35
for f in FR:
    fn=f'{OUT}/{f:03d}.png'
    if os.path.exists(fn): continue
    import time; t0=time.time(); frame(f); print('SDF',time.time()-t0,flush=True); S.render.filepath=os.path.abspath(fn); bpy.ops.render.render(write_still=True)
