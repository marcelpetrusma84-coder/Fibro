# Maakt de extra schepen voor HexGL (25 dec 2026, Marcel): de 11 schepen van Quaternius (Ultimate Spaceships, CC0),
# van OBJ (uit Blender, export.py hieronder) naar een klein JSON-bestand dat hexgl-schepen.js leest:
#   { v: [x,y,z,...], t: [u,v,...], i: [a,b,c,...], maat: [breedte, hoogte, lengte], achter: z van de achterkant }
# Elk schip past in 7 breed en 9 lang (de Feisar is 5,4 bij 8,4), met de onderkant op y = 0 en de neus naar +z.
# Gebruik: python3 tests/gen/hexgl_schepen.py <map met .obj> <map met textures (Quaternius-pakket/meshes)>
import sys, os, json, glob
from PIL import Image
OBJ, TEX = sys.argv[1], sys.argv[2]
UIT = os.path.join(os.path.dirname(__file__), '..', '..', 'vendor', 'hexgl', 'schepen')
BREED, LANG = 7.0, 9.0
for pad in sorted(glob.glob(os.path.join(OBJ, '*.obj'))):
    naam = os.path.basename(pad)[:-4]
    v, vt, hoeken, uniek, tris = [], [], [], {}, []
    for regel in open(pad):
        d = regel.split()
        if not d: continue
        if d[0] == 'v': v.append([float(x) for x in d[1:4]])
        elif d[0] == 'vt': vt.append([float(x) for x in d[1:3]])
        elif d[0] == 'f':
            hk = []
            for c in d[1:]:
                p = c.split('/'); sl = (int(p[0]) - 1, int(p[1]) - 1 if len(p) > 1 and p[1] else -1)
                if sl not in uniek: uniek[sl] = len(hoeken); hoeken.append(sl)
                hk.append(uniek[sl])
            for k in range(1, len(hk) - 1): tris += [hk[0], hk[k], hk[k + 1]]
    xs = [p[0] for p in v]; ys = [p[1] for p in v]; zs = [p[2] for p in v]
    f = min(LANG / (max(zs) - min(zs)), BREED / (max(xs) - min(xs)))
    cx = (max(xs) + min(xs)) / 2; cz = (max(zs) + min(zs)) / 2; by = min(ys)
    pos, uv = [], []
    for vi, ti in hoeken:
        x, y, z = v[vi]
        pos += [round((x - cx) * f, 3), round((y - by) * f, 3), round((z - cz) * f, 3)]
        u = vt[ti] if ti >= 0 else [0, 0]
        uv += [round(u[0], 4), round(u[1], 4)]
    maat = [round((max(xs) - min(xs)) * f, 2), round((max(ys) - min(ys)) * f, 2), round((max(zs) - min(zs)) * f, 2)]
    json.dump({'naam': naam, 'v': pos, 't': uv, 'i': tris, 'maat': maat, 'achter': -maat[2] / 2}, open(os.path.join(UIT, naam + '.json'), 'w'), separators=(',', ':'))
    tex = Image.open(os.path.join(TEX, naam, 'textures', naam.capitalize() + '_Purple.png')).convert('RGB')
    tex.resize((1024, 1024), Image.LANCZOS).save(os.path.join(UIT, naam + '.webp'), quality=85, method=6)
    tex.resize((512, 512), Image.LANCZOS).save(os.path.join(UIT, naam + '-klein.webp'), quality=85, method=6)
    print(naam, len(hoeken), 'hoeken', len(tris) // 3, 'driehoeken', maat)

# export.py (Blender, pip install bpy):
#   for blend in glob('blender/*.blend'): bpy.ops.wm.open_mainfile(filepath=blend)
#   bpy.ops.wm.obj_export(filepath=naam + '.obj', export_materials=False, export_uv=True, export_triangulated_mesh=True, forward_axis='NEGATIVE_Z', up_axis='Y')
