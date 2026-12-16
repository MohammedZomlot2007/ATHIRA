"""ATHIRA, the sixth hour. Model with Blender 5.2 in background mode from project root."""
import bpy as b
from mathutils import Vector
from math import pi, cos, sin, radians
from pathlib import Path
import os
import numpy as np

cwd = Path.cwd()
art = cwd/'art'
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
sc.cycles.samples=24
sc.cycles.max_bounces=14
sc.cycles.transmission_bounces=12
sc.cycles.use_denoising=True
sc.cycles.sample_clamp_indirect=4
sc.view_settings.view_transform='AgX'

def material(name, base, metallic=0., rough=.1,transmission=0.):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*base,1)
    p.inputs['Metallic'].default_value=metallic
    p.inputs['Roughness'].default_value=rough
    p.inputs['Transmission Weight'].default_value=transmission
    return m
gold=material('Gold',(.91,.537,.195),1,.185)
foil=material('Foil',(1,.697,.282),.84,.218)
onyx=material('Onyx',(.009,.007,.008),.58,.29)
obsidian=material('Obsidian',(.024,.021,.02),.76,.23)
shell=material('Crystal',(.988,.963,.91),0,.052,1)
drink=material('Nectar',(.56,.115,.012),0,.09,.95)
p=foil.node_tree.nodes.get('Principled BSDF')
p.inputs['Emission Color'].default_value=(1,.656,.205,1)
p.inputs['Emission Strength'].default_value=.86
shadow=material('Intaglio',(.039,.009,.002),.54,.33)
# Small chamfers soften every edge of the cut crystal. Front is -Y, up is +Z.
def obj(name,verts,faces,m):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    o=b.data.objects.new(name,mesh)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    return o
def soft(o,r,n=3):
    bevel=o.modifiers.new('Polish','BEVEL')
    bevel.width=r
    bevel.segments=n
    bevel.limit_method='ANGLE'
    bevel.angle_limit=.12
    bevel.harden_normals=True
    o.modifiers.new('Face finish','WEIGHTED_NORMAL')
    return o
def rings(name,layers,mat):
    n=len(layers[0]); z=(len(layers)-1)*n
    faces=[tuple(range(n-1,-1,-1)),tuple(range(z,z+n))]
    for i in range(len(layers)-1):
        for j in range(n):
            a=i*n+j; d=i*n+(j+1)%n
            faces.append((a,d,d+n,a+n))
    return obj(name,[p for layer in layers for p in layer],faces,mat)
def cut(x,y,c,z):
    return [(a,b,z) for a,b in [(-x+c,-y),(x-c,-y),(x,-y+c),(x,y-c),(x-c,y),(-x+c,y),(-x,y-c),(-x,-y+c)]]
def bottle():
    soft(rings('Crystal', [cut(*row) for row in [
        (1.214,.594,.234,-2.1),(1.31,.69,.28,-2.015),(1.34,.72,.285,-1.935),
        (1.34,.72,.285,.625),(1.31,.69,.27,.708),(1.163,.535,.222,.863),
        (.985,.455,.22,.906)]],shell),.033,4)
    soft(rings('Nectar',[cut(*row) for row in [
        (1.061,.445,.213,-1.843),(1.203,.588,.245,-1.706),
        (1.203,.588,.245,.466),(1.152,.537,.226,.562)]],drink),.046)
def disc(name,radius,z,h,mat,bevel=.009,N=96):
    layers=[[(radius*cos(j*2*pi/N),radius*sin(j*2*pi/N),a) for j in range(N)] for a in (z-h/2,z+h/2)]
    return soft(rings(name,layers,mat),bevel,2)
bottle()
disc('Mount',.525,.92,.062,onyx)
disc('Seal',.514,.957,.029,gold,.004)
disc('Neck',.461,1.067,.222,gold,.017)
disc('Groove',.463,1.002,.014,obsidian,.002)
disc('Spout',.315,1.224,.164,obsidian)
disc('Lip',.666,1.197,.073,onyx)
disc('Belt',.695,1.254,.054,gold,.007)
disc('Guard',.714,1.315,.08,onyx)
# 96 deep cut flutes are real ridges on the lacquered lid.
layers=[]
for z,rad in [(1.345,.697),(1.37,.718),(1.992,.718),(2.015,.697)]:
    layer=[]
    for j in range(384):
        a=2*pi*j/384
        r=rad-(.019 if j%4 in (0,3) else 0.)
        layer.append((r*cos(a),r*sin(a),z))
    layers.append(layer)
rings('Flutes',layers,obsidian)
disc('Fine wire',.700,2.021,.016,gold,.003)
disc('Crown',.695,2.057,.059,onyx,.018)
disc('Rim',.597,2.085,.008,gold,.002)
disc('Lacquer',.585,2.089,.009,onyx,.002)
# Fine inlaid circles and 48 tapered dial marks on the crown.
def inlay(name,zin,rad,width):
    vs=[]; fs=[]
    for j in range(192):
        a=j*pi/96
        for r in (rad-width,rad):
            vs.append((r*cos(a),r*sin(a),zin))
        k=j*2
        fs.append((k,k+1,(k+3)%384,(k+2)%384))
    obj(name,vs,fs,gold)
inlay('Fine inner line',2.0945,.436,.004)
inlay('Fine outer line',2.0945,.545,.007)
marks=[]; faces=[]
for j in range(48):
    a=j*pi/24
    u=.008 if j%6==0 else .0039
    k=len(marks)
    for r,d in [(.452 if j%6==0 else .497,-u*.23),(.529,-u),(.529,u),(.452 if j%6==0 else .497,u*.23)]:
        marks.append((r*cos(a)-d*sin(a),r*sin(a)+d*cos(a),2.095))
    faces.append((k,k+1,k+2,k+3))
obj('Wind indices',marks,faces,foil)
disc('Fine necklace',.465,1.149,.011,gold,.002)
disc('Groove II',.463,1.129,.009,obsidian,.001)
def compass(name,z,front=True,scale=1):
    verts=[]
    for j in range(16):
        a=2*pi*j/16; r=scale*(.179 if j%4==0 else .127 if j%2==0 else .044)
        x,y=cos(a)*r,sin(a)*r
        verts.append((x,-.724,z+1.21*y) if front else (x,y,z))
    verts.append((0,-.741,z) if front else (0,0,z+.012))
    obj(name,verts,[(16,i,(i+1)%16) for i in range(16)],foil)
compass('Monogram',.086)
compass('Wind rose',2.095,False,2.15)
def font(asset,weight):
    f=next((cwd/'node_modules/@fontsource'/asset/'files').glob(asset+'-latin-'+str(weight)+'-normal.woff'))
    return b.data.fonts.load(str(f))
serif=font('cormorant-garamond',600)
sans=font('inter',500)
def textline(name,word,width,z,font,track,front=True):
    cu=b.data.curves.new(name,'FONT')
    cu.font=font
    cu.body=word
    cu.space_character=track
    cu.align_x='CENTER'
    cu.align_y='CENTER'
    cu.resolution_u=6
    cu.extrude=.002
    cu.bevel_depth=.00056
    cu.bevel_resolution=0
    o=b.data.objects.new(name,cu)
    sc.collection.objects.link(o)
    o.data.materials.append(foil)
    b.context.view_layer.update()
    ratio=width/max(o.dimensions.x,.001)
    o.scale=(ratio,ratio,1)
    o.visible_transmission=False
    o.location=(0,-.724 if front else .724,z)
    o.rotation_euler=(pi/2,0,0 if front else pi)
    return o
textline('Signature','ATHIRA',1.888,-.478,serif,1.096)
textline('Edition','EAU DE PARFUM',1.134,-.858,sans,1.46)
textline('Origin','ATHIRA',1.24,-.513,serif,1.16,False)
textline('Notes','BERGAMOT    JASMINE    AMBER',1.53,-.836,sans,1.24,False)
textline('Makers mark','M Z',.22,-1.488,sans,1.25,False)
for x in (-1,1):
    obj('Fillet',[(x*.044,-.724,-1.408),(x*.221,-.724,-1.405),(x*.044,-.724,-1.401)],[(0,1,2) if x>0 else (2,1,0)],foil)
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=b.data.objects['Crystal']
b.ops.object.convert(target='MESH')
b.ops.export_scene.gltf(filepath=str(art/'flacon.glb'),export_format='GLB',export_materials='NONE',export_apply=True,export_texcoords=False,export_yup=True,export_animations=False)
# The CC0 studio light that also feeds the runtime environment sampler.
env=Path(b.utils.system_resource('DATAFILES'))/'studiolights/world/studio.exr'
tex=b.data.images.load(str(env))
w,h=tex.size
pixels=np.empty(w*h*4,dtype=np.float32)
tex.pixels.foreach_get(pixels)
rgb=pixels.reshape(h,w,4)[:,:,:3].reshape(256,h//256,512,w//512,3).mean(axis=(1,3))
# A logarithmic curve stores the unbounded HDR card intensities for WebGL.
out=np.round(np.clip(np.log2(1+16*np.maximum(0,rgb))/15,0,1)*255).astype('uint8')
np.concatenate([out,np.full((256,512,1),255,dtype='uint8')],axis=2).tofile(str(art/'studio.bin'))
world=sc.world=b.data.worlds.new('ATHIRA studio')
world.use_nodes=True
node=world.node_tree.nodes.new('ShaderNodeTexEnvironment')
node.image=tex
bg=world.node_tree.nodes.get('Background')
world.node_tree.links.new(node.outputs[0],bg.inputs[0])
bg.inputs[1].default_value=.31
def softbox(name,loc,size,height,power,col):
    light=b.data.lights.new(name,'AREA')
    light.shape='RECTANGLE'
    light.size=size;light.size_y=height
    light.energy=power;light.color=col
    o=b.data.objects.new(name,light)
    sc.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
softbox('Key',(-4,-4,3),1.2,6,420,(1,.82,.63))
softbox('Strip',(4,-3,1),.55,5,450,(1,.8,.55))
softbox('Rim',(1,3,3),2,4,238,(1,.54,.22))
softbox('Fill',(0,4,-1),2.6,4,8,(1,.7,.29))
b.ops.object.camera_add(location=(2.6,-14.8,1.16))
sc.camera=b.context.object
sc.camera.rotation_euler=(-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.lens=104
sc.camera.rotation_euler.rotate_axis('Z',radians(7))
sc.render.resolution_x=sc.render.resolution_y=720
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(cwd.parent/'flacon.blend'))
sc.render.filepath=str(cwd.parent/'jewel.png')
b.ops.render.render(write_still=True)

