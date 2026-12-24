"""
Standalone Blender 5.3 script: Build handcrafted Circular Magic Unicorn Stable
for Unicorn Island 3D (BC Winter Quest).

Saves:
  assets/blender/unicorn_stable.blend
  public/models/unicorn_stable.glb

EXACT geometry matching src/world/biomes.js (Three.js coords, +Z forward, +Y up):
  radius = 5.2, wallH = 3.15, doorHalfAngle = 0.39 rad (~44° opening at +Z)
  Floor top y = 0.16
  Doorway jambs: (±1.98, z = 4.81)
  Interior r < 5.06 left CLEAR for procedural innerWall Unicorn Magic Mural cylinder!
  4 radial stall dividers at -79.5°, -26.5°, 26.5°, 79.5° (measured from -Z back)
  5 radial stalls at -106°, -53°, 0°, 53°, 106° (measured from -Z back)
  Hinged door pivots:
    Stable_Door_L: (-1.84, 0.16, 4.85)
    Stable_Door_R: ( 1.84, 0.16, 4.85)
  Cut-away roof parts named Stable_Roof_* and Stable_Roof_WinterSnow_*.

NEVER calls bpy.ops.wm.read_factory_settings().
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = "/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest"
BLEND_OUT = os.path.join(REPO_ROOT, "assets/blender/unicorn_stable.blend")
GLB_OUT = os.path.join(REPO_ROOT, "public/models/unicorn_stable.glb")

RADIUS = 5.2
WALL_H = 3.15
DOOR_HALF_ANGLE = 0.39
FLOOR_Y = 0.16
DOOR_Z = RADIUS * math.cos(DOOR_HALF_ANGLE)       # ~4.8096
DOOR_HALF_W = RADIUS * math.sin(DOOR_HALF_ANGLE)  # ~1.9765
THETA_LEN = math.pi * 2.0 - DOOR_HALF_ANGLE * 2.0


def t2b(x, y, z):
    """Three.js (X right, Y up, Z forward) -> Blender (X right, -Z depth, Y up)."""
    return (x, -z, y)


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        if col != bpy.context.scene.collection:
            bpy.data.collections.remove(col)
    try:
        bpy.data.orphans_purge(do_recursive=True)
    except Exception:
        pass


def make_mat(name, color, roughness=0.75, metallic=0.0, emission=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = mat.node_tree.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def finish_mesh(name, bm, mat, smooth=True, collection=None, pivot_t=(0.0, 0.0, 0.0)):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.location = Vector(t2b(*pivot_t))
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)
    if collection is not None:
        collection.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def t_rot_to_b(rx, ry, rz):
    r_t = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    c_mat = Matrix((
        (1, 0, 0, 0),
        (0, 0, -1, 0),
        (0, 1, 0, 0),
        (0, 0, 0, 1),
    ))
    return c_mat @ r_t @ c_mat.transposed()


def add_box_t(bm, cx, cy, cz, sx, sy, sz, rot_euler=(0.0, 0.0, 0.0), bevel_amt=0.0):
    mat_scale = Matrix.Diagonal((sx, sz, sy, 1.0))
    r_b = t_rot_to_b(*rot_euler)
    t_b = Matrix.Translation(Vector(t2b(cx, cy, cz)))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=t_b @ r_b @ mat_scale)
    if bevel_amt > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_amt, segments=1, affect="EDGES", clamp_overlap=True)
    return res["verts"]


def add_cyl_t(bm, cx, cy, cz, r1, r2, length, segs=12, axis="Y", rot_euler=None, cap=True):
    base_mat = Matrix.Identity(4)
    if axis == "X":
        base_mat = Matrix.Rotation(math.pi * 0.5, 4, "Y")
    elif axis == "Z":
        base_mat = Matrix.Rotation(math.pi * 0.5, 4, "X")
    if rot_euler is not None:
        base_mat = t_rot_to_b(*rot_euler) @ base_mat
    t_b = Matrix.Translation(Vector(t2b(cx, cy, cz)))
    res = bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=length, matrix=t_b @ base_mat
    )
    return res["verts"]


def add_star_3d(bm, cx, cy, cz, outer_r=0.34, inner_r=0.14, depth=0.10, points=5, rot_y=0.0):
    """5-pointed beveled 3D star facing +Z (rotated by rot_y around Y)."""
    cyaw, syaw = math.cos(rot_y), math.sin(rot_y)

    def xform(lx, ly, lz):
        wx = cx + lx * cyaw + lz * syaw
        wz = cz - lx * syaw + lz * cyaw
        return Vector(t2b(wx, cy + ly, wz))

    front_c = bm.verts.new(xform(0.0, 0.0, depth * 0.6))
    back_c = bm.verts.new(xform(0.0, 0.0, -depth * 0.6))
    ring = []
    for i in range(points * 2):
        ang = (i / (points * 2)) * math.pi * 2.0 + math.pi * 0.5
        r = outer_r if i % 2 == 0 else inner_r
        ring.append(bm.verts.new(xform(math.cos(ang) * r, math.sin(ang) * r, 0.0)))
    n = len(ring)
    for i in range(n):
        v0 = ring[i]
        v1 = ring[(i + 1) % n]
        bm.faces.new((front_c, v0, v1))
        bm.faces.new((back_c, v1, v0))


def build_body(col, mats, rng):
    bm_floor = bmesh.new()
    bm_stone = bmesh.new()
    bm_wall = bmesh.new()
    bm_trim = bmesh.new()
    bm_gold = bmesh.new()
    bm_med_pink = bmesh.new()
    bm_straw = bmesh.new()
    bm_hay = bmesh.new()
    bm_twine = bmesh.new()
    bm_oak = bmesh.new()
    bm_apple = bmesh.new()
    bm_mirror = bmesh.new()

    # Circular timber floor deck (top at EXACT y=0.16)
    add_cyl_t(bm_floor, 0.0, 0.08, 0.0, 5.45, 5.35, 0.16, segs=36, axis="Y")

    # Stone foundation plinth ring around exterior wall (clear of doorway + interior)
    plinth_segs = 30
    for i in range(plinth_segs):
        t = (i + 0.5) / plinth_segs
        a = DOOR_HALF_ANGLE + t * THETA_LEN
        arc_w = (THETA_LEN * (RADIUS + 0.10)) / plinth_segs
        px = math.sin(a) * (RADIUS + 0.10)
        pz = math.cos(a) * (RADIUS + 0.10)
        add_box_t(bm_stone, px, 0.24, pz, arc_w * 0.96, 0.44, 0.24, rot_euler=(0.0, a, 0.0), bevel_amt=0.03)

    # Exterior vertical cedar plank circular wall (r = 5.26, leaves r < 5.06 completely open for innerWall murals!)
    plank_count = 64
    plank_w = (THETA_LEN * (RADIUS + 0.06)) / plank_count
    for i in range(plank_count):
        t = (i + 0.5) / plank_count
        a = DOOR_HALF_ANGLE + t * THETA_LEN
        px = math.sin(a) * (RADIUS + 0.07)
        pz = math.cos(a) * (RADIUS + 0.07)
        depth_var = 0.08 + (i % 3) * 0.012
        add_box_t(bm_wall, px, WALL_H * 0.5 + 0.12, pz, plank_w * 0.95, WALL_H, depth_var, rot_euler=(0.0, a, 0.0))

    # Top & mid circular timber belt/rim caps (strictly outside r >= 5.08)
    rim_segs = 32
    for i in range(rim_segs):
        t = (i + 0.5) / rim_segs
        a = DOOR_HALF_ANGLE + t * THETA_LEN
        arc_w = (THETA_LEN * RADIUS) / rim_segs
        # Top cap
        add_box_t(bm_trim, math.sin(a) * RADIUS, WALL_H + 0.12, math.cos(a) * RADIUS,
                  arc_w * 1.04, 0.12, 0.28, rot_euler=(0.0, a, 0.0))
        # Exterior wainscot band
        add_box_t(bm_trim, math.sin(a) * (RADIUS + 0.13), 1.15, math.cos(a) * (RADIUS + 0.13),
                  arc_w * 1.03, 0.12, 0.10, rot_euler=(0.0, a, 0.0))

    # Exterior pilasters + magic star medallions
    for i in range(6):
        a = DOOR_HALF_ANGLE + 0.35 + (i / 5.0) * (THETA_LEN - 0.7)
        px = math.sin(a) * (RADIUS + 0.14)
        pz = math.cos(a) * (RADIUS + 0.14)
        add_box_t(bm_stone, px, 0.34, pz, 0.34, 0.42, 0.30, rot_euler=(0.0, a, 0.0), bevel_amt=0.02)
        add_box_t(bm_trim, px, WALL_H * 0.5 + 0.18, pz, 0.24, WALL_H, 0.22, rot_euler=(0.0, a, 0.0), bevel_amt=0.015)
        if i in (1, 3, 4):
            mx = math.sin(a) * (RADIUS + 0.20)
            mz = math.cos(a) * (RADIUS + 0.20)
            add_cyl_t(bm_trim, mx, 2.15, mz, 0.58, 0.58, 0.06, segs=18, axis="Z", rot_euler=(0.0, a, 0.0))
            med_bm = bm_gold if i == 3 else bm_med_pink
            add_star_3d(med_bm, mx + math.sin(a) * 0.05, 2.15, mz + math.cos(a) * 0.05,
                        outer_r=0.42, inner_r=0.18, depth=0.09, rot_y=a)

    # Grand arched timber portico at +Z (jambs at EXACT (±1.98, z=4.81))
    for s in (-1, 1):
        jx = s * DOOR_HALF_W
        add_box_t(bm_stone, jx, 0.28, DOOR_Z, 0.44, 0.48, 0.46, bevel_amt=0.025)
        add_box_t(bm_trim, jx, WALL_H * 0.5 + 0.12, DOOR_Z, 0.32, WALL_H + 0.20, 0.36, bevel_amt=0.02)
        # Decorative corbel bracket
        add_box_t(bm_trim, jx - s * 0.26, 2.62, DOOR_Z + 0.06, 0.16, 0.52, 0.18, rot_euler=(0.0, 0.0, s * 0.65))

    # Segmented arched timber beam spanning doorway
    arch_segs = 14
    for i in range(arch_segs):
        t = (i + 0.5) / arch_segs
        ang = t * math.pi
        ax = math.cos(ang) * DOOR_HALF_W
        ay = 2.25 + math.sin(ang) * DOOR_HALF_W
        seg_len = (math.pi * DOOR_HALF_W) / arch_segs * 1.12
        add_box_t(bm_trim, ax, ay, DOOR_Z + 0.02, seg_len, 0.28, 0.36, rot_euler=(0.0, 0.0, ang - math.pi * 0.5), bevel_amt=0.02)
    # Golden star crest at arch apex (y=4.35, z=DOOR_Z+0.15)
    add_star_3d(bm_gold, 0.0, 4.35, DOOR_Z + 0.18, outer_r=0.40, inner_r=0.17, depth=0.14)

    # 4 radial stall dividers at EXACT angles -79.5°, -26.5°, 26.5°, 79.5° (from -Z back)
    for deg in (-79.5, -26.5, 26.5, 79.5):
        rad = math.radians(deg)
        dx = math.sin(rad) * 3.65
        dz = -math.cos(rad) * 3.65
        ry = -rad
        # Outer & inner vertical posts + top/mid/bottom rails + slats
        for end_off in (-0.98, 0.98):
            px = dx + end_off * math.sin(ry)
            pz = dz + end_off * math.cos(ry)
            add_box_t(bm_trim, px, 0.78, pz, 0.15, 1.24, 0.15, rot_euler=(0.0, ry, 0.0), bevel_amt=0.015)
        add_box_t(bm_trim, dx, 1.24, dz, 0.13, 0.11, 2.04, rot_euler=(0.0, ry, 0.0), bevel_amt=0.01)
        add_box_t(bm_trim, dx, 0.80, dz, 0.11, 0.09, 2.02, rot_euler=(0.0, ry, 0.0))
        add_box_t(bm_wall, dx, 0.44, dz, 0.10, 0.52, 2.02, rot_euler=(0.0, ry, 0.0))

    # 5 radial stalls at -106°, -53°, 0°, 53°, 106° (sculpted straw beds & tied hay bales)
    for idx, deg in enumerate((-106, -53, 0, 53, 106)):
        rad = math.radians(deg)
        cx = math.sin(rad) * 3.55
        cz = -math.cos(rad) * 3.55
        ry = -rad
        tx, tz = math.cos(ry), -math.sin(ry)
        nx, nz = math.sin(ry), math.cos(ry)

        def s_pt(lx, ly, lz):
            return (cx + lx * tx + lz * nx, FLOOR_Y + ly, cz + lx * tz + lz * nz)

        # Sculpted straw bed mound
        add_box_t(bm_straw, *s_pt(0.0, 0.045, 0.0), 1.66, 0.09, 2.02, rot_euler=(0.0, ry, 0.0), bevel_amt=0.03)
        # Tied hay bale tucked on alternating side
        bx_local = -0.45 if idx % 2 == 0 else 0.45
        add_box_t(bm_hay, *s_pt(bx_local, 0.25, -0.78), 0.68, 0.40, 0.52, rot_euler=(0.0, ry + 0.08, 0.0), bevel_amt=0.04)
        for strap_off in (-0.18, 0.18):
            add_box_t(bm_twine, *s_pt(bx_local + strap_off, 0.25, -0.78), 0.028, 0.42, 0.54, rot_euler=(0.0, ry + 0.08, 0.0))

    # Indoor Care Station 1: Sculpted Oak Feed Table (-3.15, 0.16, 2.45) + apples
    fx, fz = -3.15, 2.45
    add_box_t(bm_oak, fx, FLOOR_Y + 0.52, fz, 1.35, 0.08, 0.72, bevel_amt=0.015)
    for lx in (-0.56, 0.56):
        for lz in (-0.26, 0.26):
            add_box_t(bm_oak, fx + lx, FLOOR_Y + 0.25, fz + lz, 0.10, 0.50, 0.10, bevel_amt=0.01)
    add_box_t(bm_oak, fx, FLOOR_Y + 0.18, fz, 1.12, 0.06, 0.52)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0
        bmesh.ops.create_uvsphere(
            bm_apple, u_segments=8, v_segments=6, radius=0.115,
            matrix=Matrix.Translation(Vector(t2b(fx + math.cos(a) * 0.24, FLOOR_Y + 0.66 + (i % 2) * 0.05, fz + math.sin(a) * 0.18)))
        )

    # Indoor Care Station 2: Sculpted Oak Brush Table (3.15, 0.16, 2.45) + gilded mirror
    bx, bz = 3.15, 2.45
    add_box_t(bm_oak, bx, FLOOR_Y + 0.52, bz, 1.35, 0.08, 0.72, bevel_amt=0.015)
    for lx in (-0.56, 0.56):
        for lz in (-0.26, 0.26):
            add_box_t(bm_oak, bx + lx, FLOOR_Y + 0.25, bz + lz, 0.10, 0.50, 0.10, bevel_amt=0.01)
    add_box_t(bm_oak, bx, FLOOR_Y + 0.18, bz, 1.12, 0.06, 0.52)
    add_box_t(bm_gold, bx, FLOOR_Y + 1.00, bz - 0.18, 0.86, 0.96, 0.09, bevel_amt=0.02)
    add_box_t(bm_mirror, bx, FLOOR_Y + 1.00, bz - 0.125, 0.68, 0.78, 0.02)

    # Carved Wooden Drinking Trough (-3.9, 0.36, 0.85), rotY = pi/2 - 0.25
    trx, trz = -3.9, 0.85
    tr_ry = math.pi * 0.5 - 0.25
    tnx, tnz = math.sin(tr_ry), math.cos(tr_ry)
    ttx, ttz = math.cos(tr_ry), -math.sin(tr_ry)

    def tr_pt(lx, ly, lz):
        return (trx + lx * ttx + lz * tnx, ly, trz + lx * ttz + lz * tnz)

    # Bottom + 4 carved walls (leaving hollow interior clear for procedural troughWater at y=0.59!)
    add_box_t(bm_oak, *tr_pt(0.0, 0.21, 0.0), 1.35, 0.10, 0.58, rot_euler=(0.0, tr_ry, 0.0), bevel_amt=0.01)
    for side in (-1, 1):
        add_box_t(bm_oak, *tr_pt(0.0, 0.42, side * 0.24), 1.35, 0.34, 0.09, rot_euler=(0.0, tr_ry, 0.0), bevel_amt=0.01)
        add_box_t(bm_oak, *tr_pt(side * 0.63, 0.42, 0.0), 0.09, 0.34, 0.56, rot_euler=(0.0, tr_ry, 0.0), bevel_amt=0.01)

    finish_mesh("Stable_Body_Floor", bm_floor, mats["floor"], smooth=True, collection=col)
    finish_mesh("Stable_Body_StonePlinth", bm_stone, mats["stone"], smooth=False, collection=col)
    finish_mesh("Stable_Body_WallCedar", bm_wall, mats["cedar"], smooth=False, collection=col)
    finish_mesh("Stable_Body_Trim", bm_trim, mats["dark_trim"], smooth=False, collection=col)
    finish_mesh("Stable_Body_Gold", bm_gold, mats["gold"], smooth=True, collection=col)
    finish_mesh("Stable_Body_Medallions", bm_med_pink, mats["pink_medallion"], smooth=True, collection=col)
    finish_mesh("Stable_Body_StrawBeds", bm_straw, mats["straw"], smooth=True, collection=col)
    finish_mesh("Stable_Body_HayBales", bm_hay, mats["hay"], smooth=True, collection=col)
    finish_mesh("Stable_Body_HayTwine", bm_twine, mats["dark_trim"], smooth=False, collection=col)
    finish_mesh("Stable_Body_CareFurniture", bm_oak, mats["oak"], smooth=False, collection=col)
    finish_mesh("Stable_Body_Apples", bm_apple, mats["apple"], smooth=True, collection=col)
    finish_mesh("Stable_Body_MirrorGlass", bm_mirror, mats["mirror"], smooth=False, collection=col)


def build_door_leaf(name, pivot_t, side, col, mats):
    """Build one hinged arched stable door leaf with its origin at the EXACT pivot."""
    bm_door = bmesh.new()
    bm_trim = bmesh.new()
    bm_gold = bmesh.new()
    w = DOOR_HALF_W - 0.18  # ~1.796
    h = 2.08
    # Leaf extends +X for left door (side=-1) and -X for right door (side=+1)
    dir_x = 1.0 if side < 0 else -1.0
    cx = dir_x * (w * 0.5)
    add_box_t(bm_door, cx, h * 0.5, 0.0, w, h, 0.13, bevel_amt=0.015)
    # Cross-brace panels & timber frame
    add_box_t(bm_trim, cx, h - 0.10, 0.0, w + 0.02, 0.18, 0.16)
    add_box_t(bm_trim, cx, 0.10, 0.0, w + 0.02, 0.18, 0.16)
    add_box_t(bm_trim, cx, h * 0.5, 0.0, w * 0.88, 0.12, 0.16, rot_euler=(0.0, 0.0, -dir_x * 0.62))
    # Brass ring handle
    hx = dir_x * (w - 0.24)
    add_cyl_t(bm_gold, hx, 1.02, 0.10, 0.085, 0.085, 0.05, axis="Z", segs=12)

    # Combine into a single multi-material object so pivot/rotation in Three.js is unified!
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mats["door_violet"])
    obj.data.materials.append(mats["dark_trim"])
    obj.data.materials.append(mats["gold"])

    bm_all = bmesh.new()
    for mat_idx, part_bm in ((0, bm_door), (1, bm_trim), (2, bm_gold)):
        part_mesh = bpy.data.meshes.new(f"_{name}_tmp")
        part_bm.to_mesh(part_mesh)
        part_bm.free()
        temp_bm = bmesh.new()
        temp_bm.from_mesh(part_mesh)
        for f in temp_bm.faces:
            f.material_index = mat_idx
        temp_bm.to_mesh(part_mesh)
        temp_bm.free()
        bm_all.from_mesh(part_mesh)
        bpy.data.meshes.remove(part_mesh)

    bm_all.normal_update()
    bm_all.to_mesh(mesh)
    bm_all.free()
    for p in mesh.polygons:
        p.use_smooth = False

    obj.location = Vector(t2b(*pivot_t))
    col.objects.link(obj)
    return obj


def build_roof(col, mats):
    bm_shingles = bmesh.new()
    bm_timber = bmesh.new()
    bm_gold = bmesh.new()
    bm_snow = bmesh.new()

    base_y = WALL_H + 0.08
    cone_r = 6.08
    cone_h = 2.86
    segs = 28

    # Layered cedar-shake conical roof (5 stepped shingle tiers)
    tiers = 5
    for t_idx in range(tiers):
        f0 = t_idx / tiers
        f1 = (t_idx + 1.06) / tiers
        r_bot = cone_r * (1.0 - f0 * 0.90) + 0.06
        r_top = max(0.28, cone_r * (1.0 - min(1.0, f1) * 0.92))
        y_bot = base_y + f0 * cone_h
        y_top = base_y + min(1.0, f1) * cone_h
        add_cyl_t(bm_shingles, 0.0, (y_bot + y_top) * 0.5, 0.0, r_bot, r_top, y_top - y_bot, segs=segs, axis="Y", cap=(t_idx == 0))

    # Exposed eaves rafters ringing underneath overhang
    rafter_n = 20
    for i in range(rafter_n):
        a = (i / rafter_n) * math.pi * 2.0
        rx = math.sin(a) * 5.60
        rz = math.cos(a) * 5.60
        add_box_t(bm_timber, rx, base_y + 0.08, rz, 0.12, 0.14, 1.05, rot_euler=(0.38, a, 0.0))

    # Octagonal louvered cupola with pointed spire & golden star finial
    cup_y = WALL_H + 2.88
    add_cyl_t(bm_timber, 0.0, cup_y, 0.0, 0.78, 0.72, 0.96, segs=8, axis="Y")
    # Louver trim bands
    for ly in (-0.18, 0.0, 0.18):
        add_cyl_t(bm_timber, 0.0, cup_y + ly, 0.0, 0.80, 0.78, 0.06, segs=8, axis="Y")
    # Cupola cap spire
    add_cyl_t(bm_shingles, 0.0, cup_y + 0.84, 0.0, 0.98, 0.05, 0.78, segs=8, axis="Y")
    add_cyl_t(bm_gold, 0.0, cup_y + 1.32, 0.0, 0.04, 0.02, 0.34, segs=6, axis="Y")
    add_star_3d(bm_gold, 0.0, cup_y + 1.54, 0.0, outer_r=0.38, inner_r=0.16, depth=0.12)

    # Sculpted WinterSnow drifts draping cleanly ABOVE the conical shingle tiers
    snow_res = bmesh.ops.create_cone(
        bm_snow, cap_ends=True, cap_tris=False, segments=28,
        radius1=5.96, radius2=0.76, depth=2.60,
        matrix=Matrix.Translation(Vector(t2b(0.0, base_y + 1.56, 0.0)))
    )
    for v in snow_res["verts"]:
        # Gentle organic snow pillow scalloping along rim
        ang = math.atan2(v.co.y, v.co.x)
        r = math.hypot(v.co.x, v.co.y)
        if r > 2.2:
            bump = 1.0 + 0.045 * math.sin(ang * 7.0) + 0.025 * math.cos(ang * 11.0)
            v.co.x *= bump
            v.co.y *= bump
            v.co.z += 0.05 * math.sin(ang * 5.0)
    # Cupola cap snow cushion
    add_cyl_t(bm_snow, 0.0, cup_y + 0.92, 0.0, 0.86, 0.14, 0.56, segs=12, axis="Y")

    finish_mesh("Stable_Roof_Shingles", bm_shingles, mats["roof"], smooth=False, collection=col)
    finish_mesh("Stable_Roof_Timber", bm_timber, mats["dark_trim"], smooth=False, collection=col)
    finish_mesh("Stable_Roof_GoldStar", bm_gold, mats["gold"], smooth=True, collection=col)
    finish_mesh("Stable_Roof_WinterSnow_Drifts", bm_snow, mats["snow"], smooth=True, collection=col)


def setup_studio(col):
    key_data = bpy.data.lights.new("Studio_Key", type="SUN")
    key_data.energy = 3.6
    key_data.color = (1.0, 0.94, 0.85)
    key_obj = bpy.data.objects.new("Studio_Key", key_data)
    key_obj.rotation_euler = Euler((math.radians(50), 0.0, math.radians(-35)), "XYZ")
    col.objects.link(key_obj)

    fill_data = bpy.data.lights.new("Studio_Fill", type="AREA")
    fill_data.energy = 600.0
    fill_data.size = 14.0
    fill_data.color = (0.78, 0.89, 1.0)
    fill_obj = bpy.data.objects.new("Studio_Fill", fill_data)
    fill_obj.location = Vector(t2b(-11.0, 8.0, 10.0))
    fill_obj.rotation_euler = (Vector(t2b(0.0, 2.5, 0.0)) - fill_obj.location).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(fill_obj)

    cam_data = bpy.data.cameras.new("Cam_Front34")
    cam_data.lens = 32.0
    cam_obj = bpy.data.objects.new("Cam_Front34", cam_data)
    cam_obj.location = Vector(t2b(9.5, 6.2, 13.8))
    cam_obj.rotation_euler = (Vector(t2b(0.0, 2.6, 0.5)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.50, 0.66, 0.84, 1.0)
        bg.inputs["Strength"].default_value = 0.78


def main():
    os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
    os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
    clear_scene()

    rng = random.Random(101)
    mesh_col = bpy.data.collections.new("Stable_Export")
    studio_col = bpy.data.collections.new("Studio")
    bpy.context.scene.collection.children.link(mesh_col)
    bpy.context.scene.collection.children.link(studio_col)

    mats = {
        "floor": make_mat("Stable_FloorCedar", (0.50, 0.31, 0.17), roughness=0.78),
        "stone": make_mat("Stable_StonePlinth", (0.44, 0.47, 0.52), roughness=0.86),
        "cedar": make_mat("Stable_WallCedar", (0.54, 0.31, 0.16), roughness=0.76),
        "dark_trim": make_mat("Stable_DarkTrim", (0.20, 0.11, 0.06), roughness=0.82),
        "roof": make_mat("Stable_RoofShake", (0.26, 0.15, 0.09), roughness=0.84),
        "snow": make_mat("Stable_WinterSnow", (0.94, 0.97, 1.0), roughness=0.64),
        "gold": make_mat("Stable_Gold", (0.96, 0.78, 0.18), roughness=0.22, metallic=0.86),
        "pink_medallion": make_mat("Stable_PinkStar", (0.96, 0.45, 0.72), roughness=0.35, emission=(0.96, 0.45, 0.72), emission_strength=0.65),
        "door_violet": make_mat("Stable_DoorViolet", (0.48, 0.22, 0.92), roughness=0.50),
        "straw": make_mat("Stable_StrawBed", (0.86, 0.70, 0.28), roughness=0.95),
        "hay": make_mat("Stable_HayBale", (0.78, 0.58, 0.20), roughness=0.92),
        "oak": make_mat("Stable_OakFurniture", (0.45, 0.27, 0.14), roughness=0.68),
        "apple": make_mat("Stable_AppleRed", (0.86, 0.14, 0.14), roughness=0.30),
        "mirror": make_mat("Stable_MirrorGlass", (0.72, 0.90, 0.98), roughness=0.06, metallic=0.75),
    }

    build_body(mesh_col, mats, rng)
    build_door_leaf("Stable_Door_L", (-DOOR_HALF_W + 0.14, FLOOR_Y, DOOR_Z + 0.04), -1, mesh_col, mats)
    build_door_leaf("Stable_Door_R", (DOOR_HALF_W - 0.14, FLOOR_Y, DOOR_Z + 0.04), 1, mesh_col, mats)
    build_roof(mesh_col, mats)
    setup_studio(studio_col)

    bpy.ops.object.select_all(action="DESELECT")
    total_tris = 0
    for obj in mesh_col.objects:
        if obj.type == "MESH":
            obj.select_set(True)
            obj.data.calc_loop_triangles()
            total_tris += len(obj.data.loop_triangles)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        use_selection=True,
    )

    size_bytes = os.path.getsize(GLB_OUT) if os.path.exists(GLB_OUT) else 0
    print(f"[build_unicorn_stable] Saved {BLEND_OUT}")
    print(f"[build_unicorn_stable] Exported {GLB_OUT} ({size_bytes} bytes, {total_tris} tris)")
    return {"blend": BLEND_OUT, "glb": GLB_OUT, "bytes": size_bytes, "tris": total_tris,
            "objects": [o.name for o in mesh_col.objects if o.type == "MESH"]}


if __name__ == "__main__":
    main()
