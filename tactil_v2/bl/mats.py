# Materiales procedurales "reales" (Blender 5.2, EEVEE): madera, tela, uva, porcelana, oro, piedra, latón, cristal, vino espumoso.
import bpy, math
from lib import nodes_mat

def _p(N): return N['Principled BSDF']

def _bump(N,L,p,height_sock,strength=.2,dist=.02):
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=strength
    try: b.inputs['Distance'].default_value=dist
    except: pass
    L.new(height_sock,b.inputs['Height']); L.new(b.outputs['Normal'],p.inputs['Normal']); return b

def _ramp(N,stops):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp
    e.elements[0].position=stops[0][0]; e.elements[0].color=(*stops[0][1],1)
    e.elements[1].position=stops[-1][0]; e.elements[1].color=(*stops[-1][1],1)
    for pos,c in stops[1:-1]: el=e.elements.new(pos); el.color=(*c,1)
    return r

def _coord(N,L,scale=1.,kind='Object'):
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,scale,scale)
    L.new(tc.outputs[kind],mp.inputs['Vector']); return mp.outputs['Vector']

def wood(name='wood', dark=(0.10,0.045,0.02), light=(0.32,0.15,0.06), scale=2., rough=.38, coat=.35):
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,1.)
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale*.25,scale*4,scale*.25); L.new(v,mp.inputs['Vector'])
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3; ns.inputs['Detail'].default_value=8; ns.inputs['Distortion'].default_value=2.5
    L.new(mp.outputs[0],ns.inputs['Vector'])
    wv=N.new('ShaderNodeTexWave'); wv.wave_type='RINGS'; wv.inputs['Scale'].default_value=2.2; wv.inputs['Distortion'].default_value=9; wv.inputs['Detail'].default_value=4
    L.new(ns.outputs['Color'],wv.inputs['Vector'])
    r=_ramp(N,[(0,dark),(0.55,light),(1,(light[0]*1.3,light[1]*1.25,light[2]*1.2))]); L.new(wv.outputs['Fac'],r.inputs[0])
    L.new(r.outputs[0],p.inputs['Base Color'])
    rr=N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=rough-.12; rr.inputs['To Max'].default_value=rough+.15; L.new(wv.outputs['Fac'],rr.inputs['Value']); L.new(rr.outputs[0],p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    _bump(N,L,p,wv.outputs['Fac'],.08)
    return m

def cloth(name='cloth', col=(0.75,0.06,0.05), sheen=.8, scale=180., rough=.85):
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,scale)
    w1=N.new('ShaderNodeTexWave'); w1.inputs['Scale'].default_value=1; w1.bands_direction='X'; L.new(v,w1.inputs['Vector'])
    w2=N.new('ShaderNodeTexWave'); w2.inputs['Scale'].default_value=1; w2.bands_direction='Y'; L.new(v,w2.inputs['Vector'])
    mx=N.new('ShaderNodeMath'); mx.operation='MULTIPLY'; L.new(w1.outputs['Fac'],mx.inputs[0]); L.new(w2.outputs['Fac'],mx.inputs[1])
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=4; L.new(_coord(N,L,1.),ns.inputs['Vector'])
    mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; mc.inputs['Factor'].default_value=.18
    mc.inputs['A'].default_value=(*col,1); mc.inputs['B'].default_value=(col[0]*.6,col[1]*.6,col[2]*.6,1); L.new(ns.outputs['Fac'],mc.inputs['Factor'])
    L.new(mc.outputs['Result'],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=rough
    p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Sheen Roughness'].default_value=.4
    _bump(N,L,p,mx.outputs[0],.15)
    return m

def grape(name='grape', col=(0.55,0.68,0.18), sss=0., red=False):
    """Uva blanca translúcida: subsuperficie, capa cerosa (pruina) con rugosidad variable, venitas sutiles."""
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,1.)
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.5; ns.inputs['Detail'].default_value=3; L.new(v,ns.inputs['Vector'])
    vr=N.new('ShaderNodeTexVoronoi'); vr.inputs['Scale'].default_value=5; L.new(v,vr.inputs['Vector'])
    c2=(col[0]*1.25,col[1]*1.1,col[2]*0.6)
    r=_ramp(N,[(0.3,col),(0.7,c2)]); L.new(ns.outputs['Fac'],r.inputs[0])
    dots=N.new('ShaderNodeTexVoronoi'); dots.inputs['Scale'].default_value=38; L.new(v,dots.inputs['Vector'])
    dm=N.new('ShaderNodeMapRange'); dm.inputs['From Min'].default_value=0.; dm.inputs['From Max'].default_value=.18; dm.inputs['To Min'].default_value=1.; dm.inputs['To Max'].default_value=0.; L.new(dots.outputs['Distance'],dm.inputs['Value'])
    dc=N.new('ShaderNodeMix'); dc.data_type='RGBA'; L.new(dm.outputs[0],dc.inputs['Factor']); L.new(r.outputs[0],dc.inputs['A']); dc.inputs['B'].default_value=(col[0]*.7,col[1]*.62,col[2]*.3,1)
    L.new(dc.outputs['Result'],p.inputs['Base Color'])
    p.inputs['Subsurface Weight'].default_value=sss
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.35
    p.inputs['Emission Color'].default_value=(col[0]*1.2,col[1]*1.1,col[2]*.4,1); L.new(lw.outputs['Facing'],p.inputs['Emission Strength'])
    p.inputs['Subsurface Radius'].default_value=(1.0,0.9,0.35)
    try: p.inputs['Subsurface Scale'].default_value=.08
    except: pass
    rr=N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=.22; rr.inputs['To Max'].default_value=.4; L.new(ns.outputs['Fac'],rr.inputs['Value']); L.new(rr.outputs[0],p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value=.6; p.inputs['Coat Roughness'].default_value=.08
    _bump(N,L,p,vr.outputs['Distance'],.006)
    return m

def porcelain(name='porc', col=(0.92,0.9,0.86)):
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=.18
    p.inputs['Coat Weight'].default_value=.8; p.inputs['Coat Roughness'].default_value=.03
    p.inputs['Subsurface Weight'].default_value=.15
    return m

def metal(name='gold', col=(1.0,0.72,0.35), rough=.22, brushed=0., scratches=.15):
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Metallic'].default_value=1.
    v=_coord(N,L,1.)
    if brushed>0:
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,300); L.new(v,mp.inputs['Vector']); v=mp.outputs[0]
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=40; ns.inputs['Detail'].default_value=10; L.new(v,ns.inputs['Vector'])
    rr=N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=max(0,rough-scratches); rr.inputs['To Max'].default_value=rough+scratches; L.new(ns.outputs['Fac'],rr.inputs['Value']); L.new(rr.outputs[0],p.inputs['Roughness'])
    _bump(N,L,p,ns.outputs['Fac'],.03)
    return m

def stone(name='stone', col=(0.55,0.52,0.48), scale=3., rough=.75, wet=0.):
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,scale)
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=5; ns.inputs['Detail'].default_value=12; ns.inputs['Roughness'].default_value=.65; L.new(v,ns.inputs['Vector'])
    vr=N.new('ShaderNodeTexVoronoi'); vr.inputs['Scale'].default_value=2; L.new(v,vr.inputs['Vector'])
    dk=(col[0]*.55,col[1]*.55,col[2]*.55)
    r=_ramp(N,[(0.35,dk),(0.65,col)]); L.new(ns.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color'])
    rr=N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=rough-.3*wet-.1; rr.inputs['To Max'].default_value=rough; L.new(ns.outputs['Fac'],rr.inputs['Value']); L.new(rr.outputs[0],p.inputs['Roughness'])
    _bump(N,L,p,ns.outputs['Fac'],.35)
    return m

def cobble(name='cobble', col=(0.38,0.36,0.34), scale=1.6, wet=.6):
    """Adoquines mojados: voronoi para piedras, juntas oscuras, charcos brillantes."""
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,scale,'Object')
    vr=N.new('ShaderNodeTexVoronoi'); vr.feature='DISTANCE_TO_EDGE'; vr.inputs['Scale'].default_value=1.0; L.new(v,vr.inputs['Vector'])
    vc=N.new('ShaderNodeTexVoronoi'); vc.inputs['Scale'].default_value=1.0; L.new(v,vc.inputs['Vector'])
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=8; ns.inputs['Detail'].default_value=10; L.new(v,ns.inputs['Vector'])
    joint=N.new('ShaderNodeMapRange'); joint.inputs['From Min'].default_value=0.0; joint.inputs['From Max'].default_value=0.08; L.new(vr.outputs['Distance'],joint.inputs['Value'])
    cr=_ramp(N,[(0,(col[0]*.6,col[1]*.6,col[2]*.6)),(1,(col[0]*1.2,col[1]*1.15,col[2]*1.1))]); L.new(vc.outputs['Color'],cr.inputs[0])
    mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; L.new(joint.outputs[0],mc.inputs['Factor']); mc.inputs['A'].default_value=(0.03,0.03,0.03,1); L.new(cr.outputs[0],mc.inputs['B'])
    L.new(mc.outputs['Result'],p.inputs['Base Color'])
    # charcos: ruido grande -> zonas muy lisas
    pud=N.new('ShaderNodeTexNoise'); pud.inputs['Scale'].default_value=.15; L.new(v,pud.inputs['Vector'])
    pr=N.new('ShaderNodeMapRange'); pr.inputs['From Min'].default_value=.45; pr.inputs['From Max'].default_value=.6; pr.inputs['To Min'].default_value=.45; pr.inputs['To Max'].default_value=.04*(1-wet)+.02
    L.new(pud.outputs['Fac'],pr.inputs['Value']); L.new(pr.outputs[0],p.inputs['Roughness'])
    h=N.new('ShaderNodeMath'); h.operation='ADD'; L.new(joint.outputs[0],h.inputs[0]); L.new(ns.outputs['Fac'],h.inputs[1])
    _bump(N,L,p,h.outputs[0],.5)
    return m

def plaster(name='plaster', col=(0.78,0.62,0.45), scale=4.):
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,scale)
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=10; ns.inputs['Detail'].default_value=12; L.new(v,ns.inputs['Vector'])
    r=_ramp(N,[(0.3,(col[0]*.8,col[1]*.8,col[2]*.8)),(0.7,col)]); L.new(ns.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.85
    _bump(N,L,p,ns.outputs['Fac'],.25)
    return m

def crystal(name='crystal', tint=(0.95,0.97,1.0), fill=None):
    from lib import glass
    return glass(name,tint,.06,.02)
def crystal_rt(name='crystal', tint=(0.95,0.97,1.0), fill=None):
    """Cristal de copa: transmisión real de EEVEE (raytracing) con borde Fresnel."""
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*tint,1); p.inputs['Roughness'].default_value=.02
    p.inputs['Transmission Weight'].default_value=1.; p.inputs['IOR'].default_value=1.5
    try: m.surface_render_method='DITHERED'
    except: pass
    return m

def liquid(name='cava', col=(0.62,0.42,0.1)):
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=.05
    p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=.6
    p.inputs['Coat Weight'].default_value=1.
    return m
def liquid_rt(name='cava', col=(0.95,0.78,0.38)):
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=.03
    p.inputs['Transmission Weight'].default_value=1.; p.inputs['IOR'].default_value=1.33
    return m

def skin(name='skin', col=(0.80,0.55,0.42)):
    m,N,L=nodes_mat(name); p=_p(N)
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=.5
    p.inputs['Subsurface Weight'].default_value=.4; p.inputs['Subsurface Radius'].default_value=(1,.35,.2)
    return m

def plank(name='plank', dark=(0.2,0.12,0.06), light=(0.42,0.28,0.15)):
    """Tabla de madera de caja: veta estirada a lo largo de X, nudos sutiles."""
    m,N,L=nodes_mat(name); p=_p(N)
    v=_coord(N,L,1.)
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.5,60,60); L.new(v,mp.inputs['Vector'])
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.; ns.inputs['Detail'].default_value=10; ns.inputs['Distortion'].default_value=.8; L.new(mp.outputs[0],ns.inputs['Vector'])
    r=_ramp(N,[(0.3,dark),(0.7,light)]); L.new(ns.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.75
    _bump(N,L,p,ns.outputs['Fac'],.25)
    return m
