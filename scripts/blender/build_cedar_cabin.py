"""
Standalone Blender 5.3 script: Build handcrafted Whistler-style Cedar Lodge Cabin
for Unicorn Island 3D (BC Winter Quest).

Saves:
  assets/blender/cedar_cabin.blend
  public/models/cedar_cabin.glb

Exact collider footprint (Three.js coords, +Z forward, +Y up):
  Main cabin: [-3.05..3.05] x [-2.55..2.55]
  Porch deck: [-2.85..2.85] x [1.94..3.78]
  Chimney:    (-1.7, y=4.7..6.4, -1.2)
  Fairy lights eave reference: y=2.98, z=3.68 (left clear for procedural bulbs)

NEVER calls bpy.ops.wm.read_factory_settings().
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = "/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest"
BLEND_OUT = os.path.join(REPO_ROOT, "assets/blender/cedar_cabin.blend")
GLB_OUT = os.path.join(REPO_ROOT, "public/models/cedar_cabin.glb")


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


def make_mat(name, color, roughness=0.75, metallic=0.0, emission=None, emission_strength=0.0,
             alpha=1.0, transmission=0.0, ior=1.45):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else None
        if hasattr(mat, "surface_render_method"):
            mat.surface_render_method = "BLENDED"
    if transmission > 0.0 and "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    return mat


def add_procedural_bump_to_mat(mat, scale=18.0, detail=6.0, strength=0.14):
    """Add subtle procedural noise bump for Blender studio preview renders."""
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if not bsdf or "Normal" not in bsdf.inputs:
        return
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


def finish_mesh_object(name, bm, mat, smooth=True, collection=None):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    if collection is not None:
        collection.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def add_box_t(bm, cx, cy, cz, sx, sy, sz, rot_euler=(0.0, 0.0, 0.0), bevel_amt=0.0):
    """Add a box defined in Three.js coordinates into bmesh in Blender coordinates."""
    mat_scale = Matrix.Diagonal((sx, sz, sy, 1.0))  # swap Y/Z for Blender
    # Build Three.js rotation then convert via basis swap
    rx, ry, rz = rot_euler
    r_t = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    c_mat = Matrix((
        (1, 0, 0, 0),
        (0, 0, -1, 0),
        (0, 1, 0, 0),
        (0, 0, 0, 1),
    ))
    c_inv = c_mat.transposed()
    r_b = c_mat @ r_t @ c_inv
    t_b = Matrix.Translation(Vector(t2b(cx, cy, cz)))
    xf = t_b @ r_b @ mat_scale
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=xf)
    if bevel_amt > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel_amt, segments=1, affect="EDGES", clamp_overlap=True)
    return res["verts"]


def add_cyl_t(bm, cx, cy, cz, r1, r2, length, segs=12, axis="Y", rot_euler=None, cap=True):
    """Add a cylinder/cone defined in Three.js coords. axis in ('X','Y','Z')."""
    base_mat = Matrix.Identity(4)
    if axis == "X":
        base_mat = Matrix.Rotation(math.pi * 0.5, 4, "Y")
    elif axis == "Z":
        base_mat = Matrix.Rotation(math.pi * 0.5, 4, "X")
    if rot_euler is not None:
        rx, ry, rz = rot_euler
        r_t = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
        c_mat = Matrix((
            (1, 0, 0, 0),
            (0, 0, -1, 0),
            (0, 1, 0, 0),
            (0, 0, 0, 1),
        ))
        r_b = c_mat @ r_t @ c_mat.transposed()
        base_mat = r_b @ base_mat
    t_b = Matrix.Translation(Vector(t2b(cx, cy, cz)))
    res = bmesh.ops.create_cone(
        bm,
        cap_ends=cap,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=length,
        matrix=t_b @ base_mat,
    )
    return res["verts"]


def add_stone_block(bm, cx, cy, cz, sx, sy, sz, rng, mat_idx=0):
    """Irregular rounded river-stone block."""
    # Use a low-subdiv cube with slight bevel and vertex jitter
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    edges = list({e for v in verts for e in v.link_edges})
    b_res = bmesh.ops.bevel(bm, geom=edges, offset=0.14, segments=1, affect="EDGES", clamp_overlap=True)
    all_verts = [v for v in set(b_res["verts"]) | set(verts) if v.is_valid]
    yaw = rng.uniform(-0.04, 0.04)
    pitch = rng.uniform(-0.03, 0.03)
    cyaw, syaw = math.cos(yaw), math.sin(yaw)
    cp, sp = math.cos(pitch), math.sin(pitch)
    for v in all_verts:
        lx = v.co.x * sx * rng.uniform(0.93, 1.07)
        ly = v.co.z * sy * rng.uniform(0.92, 1.08)
        lz = -v.co.y * sz * rng.uniform(0.93, 1.07)
        # tiny rotation
        rx = lx * cyaw - lz * syaw
        rz = lx * syaw + lz * cyaw
        ry = ly * cp - rz * sp
        rz2 = ly * sp + rz * cp
        v.co = Vector(t2b(cx + rx, cy + ry, cz + rz2))
    faces = list({f for v in all_verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx


def build_foundation_and_chimney(col, mats, rng):
    bm_stone = bmesh.new()
    # Solid recessed mortar backing so gaps between individual stones show dark mortar
    bm_mortar = bmesh.new()
    add_box_t(bm_mortar, 0.0, 0.28, 0.0, 5.66, 0.56, 4.56)

    # Individual river-stone foundation blocks around the perimeter (2 courses)
    for row in range(2):
        y = 0.14 + row * 0.26
        h = 0.24
        # Front & back walls
        for z_side in (-2.30, 2.30):
            x = -2.75 + (row % 2) * 0.24
            while x < 2.82:
                w = rng.uniform(0.46, 0.68)
                cx = min(x + w * 0.5, 2.88)
                actual_w = max(0.28, (cx - x) * 2.0)
                add_stone_block(bm_stone, cx, y, z_side + rng.uniform(-0.025, 0.025),
                                actual_w * 0.96, h, rng.uniform(0.24, 0.30), rng)
                x += actual_w + 0.02
        # Left & right walls
        for x_side in (-2.84, 2.84):
            z = -2.08 + (row % 2) * 0.22
            while z < 2.15:
                d = rng.uniform(0.44, 0.64)
                cz = min(z + d * 0.5, 2.22)
                actual_d = max(0.28, (cz - z) * 2.0)
                add_stone_block(bm_stone, x_side + rng.uniform(-0.025, 0.025), y, cz,
                                rng.uniform(0.24, 0.30), h, actual_d * 0.96, rng)
                z += actual_d + 0.02

    # Stepped plinth lip stone cap (y=0.54)
    add_box_t(bm_stone, 0.0, 0.55, 0.0, 5.96, 0.12, 4.86, bevel_amt=0.02)

    # Cobblestone chimney at exact (-1.7, y=0.6..6.35, z=-1.2)
    ch_x, ch_z = -1.7, -1.2
    add_box_t(bm_mortar, ch_x, 3.65, ch_z, 0.84, 5.10, 0.84)
    # Stone courses visible from roofline upward (and backing below)
    for row in range(13):
        ry = 3.25 + row * 0.23
        taper = max(0.84, 0.96 - row * 0.008)
        off = (row % 2) * 0.14
        # 2 stones per face for crisp silhouette
        for side in (-1, 1):
            for s in (-1, 1):
                sx = rng.uniform(0.38, 0.44) * taper
                add_stone_block(bm_stone,
                                ch_x + s * (0.21 * taper) + off * 0.25 * s,
                                ry,
                                ch_z + side * (0.40 * taper),
                                sx, 0.21, 0.18, rng)
                add_stone_block(bm_stone,
                                ch_x + side * (0.40 * taper),
                                ry,
                                ch_z + s * (0.21 * taper) - off * 0.25 * s,
                                0.18, 0.21, sx, rng)
    # Stepped chimney crown & flue cap (max y=6.36, keeping y>6.4 clear for smoke!)
    add_box_t(bm_stone, ch_x, 6.20, ch_z, 1.06, 0.16, 1.06, bevel_amt=0.02)
    add_box_t(bm_stone, ch_x, 6.32, ch_z, 0.92, 0.10, 0.92, bevel_amt=0.02)
    # Dark soot flue recess
    add_box_t(bm_mortar, ch_x, 6.36, ch_z, 0.56, 0.05, 0.56)

    finish_mesh_object("Cabin_Foundation_Stone", bm_stone, mats["stone"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Mortar_Core", bm_mortar, mats["mortar"], smooth=False, collection=col)


def add_rounded_log(bm, cx, cy, cz, r, length, axis="X", segs=10):
    """Rounded cedar log with chamfered end bevels for saddle-notch silhouette."""
    add_cyl_t(bm, cx, cy, cz, r, r, length - 0.06, segs=segs, axis=axis, cap=False)
    half = length * 0.5
    for s in (-1, 1):
        ox = cx + (s * (half - 0.015) if axis == "X" else 0.0)
        oz = cz + (s * (half - 0.015) if axis == "Z" else 0.0)
        r_tip = r * 0.86
        add_cyl_t(
            bm, ox, cy, oz,
            r if s < 0 else r_tip,
            r_tip if s < 0 else r,
            0.03,
            segs=segs,
            axis=axis,
            cap=True,
        )


def build_logs_and_gables(col, mats):
    bm_logs = bmesh.new()
    bm_ends = bmesh.new()
    bm_chink = bmesh.new()

    # Recessed dark chinking core inside walls
    add_box_t(bm_chink, 0.0, 2.02, 0.0, 5.10, 2.86, 4.02)

    log_r = 0.152
    # 10 courses front/back, 9 courses side (offset half-course = authentic saddle notch)
    for r in range(10):
        ly = 0.72 + r * 0.275
        for lz in (-2.02, 2.02):
            add_rounded_log(bm_logs, 0.0, ly, lz, log_r, 6.08, axis="X", segs=10)
            for s in (-1, 1):
                add_cyl_t(bm_ends, s * 3.042, ly, lz, log_r * 0.83, log_r * 0.83, 0.016, segs=10, axis="X")
        sy = ly + 0.1375
        if sy < 3.40:
            for lx in (-2.56, 2.56):
                add_rounded_log(bm_logs, lx, sy, 0.0, log_r, 4.98, axis="Z", segs=10)
                for s in (-1, 1):
                    add_cyl_t(bm_ends, lx, sy, s * 2.492, log_r * 0.83, log_r * 0.83, 0.016, segs=10, axis="Z")

    # Stacked log gable triangles on left & right walls (matching roof pitch 0.56 rad, ridge y=5.06)
    for g_row in range(6):
        gy = 3.55 + g_row * 0.245
        half_span = max(0.28, (5.00 - gy) / math.tan(0.56))
        for lx in (-2.56, 2.56):
            add_rounded_log(bm_logs, lx, gy, 0.0, 0.132, half_span * 2.0 + 0.08, axis="Z", segs=8)
            for s in (-1, 1):
                add_cyl_t(bm_ends, lx, gy, s * (half_span + 0.04), 0.105, 0.105, 0.014, segs=8, axis="Z")

    finish_mesh_object("Cabin_Walls_Logs", bm_logs, mats["log"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Log_Ends", bm_ends, mats["log_end"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Chinking", bm_chink, mats["chink"], smooth=False, collection=col)


def build_roof_and_snow(col, mats, rng):
    bm_roof = bmesh.new()
    bm_trim = bmesh.new()
    bm_snow = bmesh.new()
    bm_icicles = bmesh.new()

    slope_ang = 0.56
    cos_a = math.cos(slope_ang)
    sin_a = math.sin(slope_ang)

    # Roof slopes (matching exact cabin proportions: width 6.55, slope len 3.25)
    for side in (-1, 1):
        rx = side * slope_ang
        cz = side * 1.12
        cy = 4.18
        # Under-deck sheathing (rot_euler=(+rx,0,0) tilts +Z downward on front, -Z downward on back -> A-frame gable)
        add_box_t(bm_roof, 0.0, cy - 0.03, cz, 6.56, 0.16, 3.26, rot_euler=(rx, 0.0, 0.0))

        # Layered cedar-shake shingle courses along each slope
        courses = 6
        for c in range(courses):
            t = (c + 0.5) / courses
            # Position from ridge (t=0) toward eave (t=1)
            dist = (t - 0.5) * 3.16
            sy = cy + 0.10 - dist * sin_a
            sz = cz + side * dist * cos_a
            shingle_w = 0.52
            num_x = 10
            step_x = 6.46 / num_x
            row_off = (c % 2) * (step_x * 0.35)
            for ix in range(num_x):
                sx = -3.23 + (ix + 0.5) * step_x + (row_off if ix < num_x - 1 else 0.0)
                sx = max(-3.16, min(3.16, sx))
                add_box_t(
                    bm_roof,
                    sx,
                    sy + rng.uniform(-0.008, 0.014),
                    sz,
                    step_x * 0.96,
                    0.055,
                    shingle_w,
                    rot_euler=(rx - side * 0.04, 0.0, 0.0),
                )

        # Exposed timber rafter tails underneath eaves
        for ix in range(9):
            tx = -2.96 + (ix / 8.0) * 5.92
            add_box_t(bm_trim, tx, cy - 0.18, cz, 0.10, 0.14, 3.42, rot_euler=(rx, 0.0, 0.0))

        # Fascia board at eave edge
        ez = side * (1.12 + 1.62 * cos_a)
        ey = 4.18 - 1.62 * sin_a - 0.08
        add_box_t(bm_trim, 0.0, ey, ez, 6.66, 0.18, 0.08, rot_euler=(rx, 0.0, 0.0))

    # Ridge beam & log purlins projecting past gable ends
    add_box_t(bm_trim, 0.0, 5.06, 0.0, 6.82, 0.24, 0.24, bevel_amt=0.02)
    for side in (-1, 1):
        add_cyl_t(bm_trim, 0.0, 4.30, side * 1.18, 0.095, 0.095, 6.72, axis="X", segs=8)

    # Sculpted WinterSnow roof pillows (named WinterSnow_* so Sunny World hides them!)
    for side in (-1, 1):
        rx = side * slope_ang
        cz = side * 1.16
        cy = 4.37
        res = bmesh.ops.create_grid(bm_snow, x_segments=14, y_segments=6, size=1.0)
        verts = res["verts"]
        # Give thickness via extrude
        faces_top = list({f for v in verts for f in v.link_faces})
        ext = bmesh.ops.extrude_face_region(bm_snow, geom=faces_top)
        ext_verts = [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]
        for v in verts:
            u = v.co.x  # -1..1 along X
            w = v.co.y  # -1..1 along slope
            # Billowing snow drift thickness
            drift = 0.20 + 0.09 * math.sin(u * 4.2 + side) * math.cos(w * 2.4)
            edge_soft = max(0.35, 1.0 - max(0.0, abs(u) - 0.82) * 2.5)
            lx = u * 3.36
            lz_s = w * 1.66
            ly_s = drift * edge_soft
            # rotate by slope around X so snow lifts outward along slope normal on both sides
            ry = ly_s * cos_a - lz_s * sin_a
            rz = side * (lz_s * cos_a + ly_s * sin_a)
            v.co = Vector(t2b(lx, cy + ry, cz + rz))
        for v in ext_verts:
            u = v.co.x
            w = v.co.y
            lx = u * 3.32
            lz_s = w * 1.62
            ly_s = -0.05
            ry = ly_s * cos_a - lz_s * sin_a
            rz = side * (lz_s * cos_a + ly_s * sin_a)
            v.co = Vector(t2b(lx, cy + ry, cz + rz))

        # Rounded overhanging eave drift roll
        roll_segs = 16
        for s_idx in range(roll_segs):
            t0 = s_idx / roll_segs
            t1 = (s_idx + 1) / roll_segs
            xm = -3.22 + ((t0 + t1) * 0.5) * 6.44
            rad = 0.145 + 0.045 * math.sin(t0 * math.pi * 5.0 + side * 1.3)
            add_cyl_t(bm_snow, xm, 3.44 - rad * 0.12, side * 2.66, rad, rad, 6.44 / roll_segs + 0.08, axis="X", segs=8)

    # Small snow cushion on chimney cap
    add_box_t(bm_snow, -1.7, 6.40, -1.2, 0.90, 0.08, 0.90, bevel_amt=0.03)

    # Gleaming translucent crystal icicles hanging from front & back eaves
    for i in range(19):
        t = i / 18.0
        ix = -3.0 + t * 6.0
        len_s = 0.24 + abs(math.sin(i * 2.17)) * 0.42
        rad = 0.034 + abs(math.cos(i * 1.7)) * 0.018
        add_cyl_t(bm_icicles, ix, 3.38 - len_s * 0.5, 2.74, 0.002, rad, len_s, axis="Y", segs=6)
        if i % 2 == 0:
            back_l = len_s * 0.82
            add_cyl_t(bm_icicles, ix, 3.38 - back_l * 0.5, -2.74, 0.002, rad * 0.88, back_l, axis="Y", segs=6)

    finish_mesh_object("Cabin_Roof_Shingles", bm_roof, mats["roof"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Roof_Timber", bm_trim, mats["timber_dark"], smooth=False, collection=col)
    finish_mesh_object("WinterSnow_CabinRoof", bm_snow, mats["snow"], smooth=True, collection=col)
    finish_mesh_object("WinterSnow_Icicles", bm_icicles, mats["icicle"], smooth=True, collection=col)


def build_porch_and_trim(col, mats):
    bm_deck = bmesh.new()
    bm_rail = bmesh.new()
    bm_stone = bmesh.new()
    bm_fw = bmesh.new()
    bm_fw_end = bmesh.new()

    # Porch deck with individual cedar plank grooves
    add_box_t(bm_deck, 0.0, 0.42, 2.86, 5.62, 0.16, 1.72, bevel_amt=0.015)
    for i in range(7):
        pz = 2.08 + i * 0.255
        add_box_t(bm_deck, 0.0, 0.53, pz, 5.60, 0.055, 0.225, bevel_amt=0.01)

    # Porch steps (matching collider footprint)
    add_box_t(bm_deck, 0.0, 0.24, 3.92, 2.12, 0.16, 0.54, bevel_amt=0.015)
    add_box_t(bm_stone, 0.0, 0.08, 4.38, 2.14, 0.14, 0.54, bevel_amt=0.02)

    # Mortised porch header beam
    add_box_t(bm_deck, 0.0, 3.04, 3.55, 5.64, 0.22, 0.22, bevel_amt=0.018)

    # Porch posts with stone footings & diagonal knee braces
    for px in (-2.55, -1.08, 1.08, 2.55):
        add_box_t(bm_stone, px, 0.62, 3.55, 0.30, 0.16, 0.30, bevel_amt=0.02)
        add_box_t(bm_deck, px, 1.84, 3.55, 0.20, 2.34, 0.20, bevel_amt=0.018)
        if abs(px) > 2.0:
            sign = 1.0 if px > 0 else -1.0
            add_box_t(bm_deck, px - sign * 0.26, 2.74, 3.55, 0.09, 0.64, 0.09, rot_euler=(0.0, 0.0, sign * 0.72))
        else:
            sign = 1.0 if px > 0 else -1.0
            add_box_t(bm_deck, px + sign * 0.22, 2.78, 3.55, 0.08, 0.50, 0.08, rot_euler=(0.0, 0.0, -sign * 0.72))

    # Porch railings (left & right wings)
    for side in (-1, 1):
        rx = side * 1.82
        add_cyl_t(bm_rail, rx, 1.24, 3.55, 0.064, 0.064, 1.48, axis="X", segs=8)
        add_cyl_t(bm_rail, rx, 0.88, 3.55, 0.046, 0.046, 1.48, axis="X", segs=8)
        for bx in (-0.42, 0.0, 0.42):
            add_cyl_t(bm_deck, rx + bx, 0.90, 3.55, 0.030, 0.036, 0.64, axis="Y", segs=6)
        # Side railing returns
        add_cyl_t(bm_rail, side * 2.55, 1.24, 2.84, 0.060, 0.060, 1.42, axis="Z", segs=8)
        add_cyl_t(bm_rail, side * 2.55, 0.88, 2.84, 0.042, 0.042, 1.42, axis="Z", segs=8)
        for bz in (2.46, 2.86, 3.22):
            add_cyl_t(bm_deck, side * 2.55, 0.90, bz, 0.028, 0.034, 0.64, axis="Y", segs=6)

    # Stacked split-firewood rack tucked neatly beside porch (-2.35, 0.62, 2.38)
    rx0, ry0, rz0 = -2.35, 0.62, 2.38
    add_box_t(bm_deck, rx0 + 0.30, ry0 - 0.02, rz0, 0.88, 0.05, 0.50)
    add_box_t(bm_deck, rx0 - 0.12, ry0 + 0.24, rz0, 0.05, 0.54, 0.48)
    add_box_t(bm_deck, rx0 + 0.72, ry0 + 0.24, rz0, 0.05, 0.54, 0.48)
    for row in range(3):
        cols = 4 - (1 if row == 2 else 0)
        for col_i in range(cols):
            fx = rx0 + col_i * 0.175 + row * 0.08
            fy = ry0 + 0.075 + row * 0.145
            add_cyl_t(bm_fw, fx, fy, rz0, 0.082, 0.086, 0.56, axis="Z", segs=7)
            for s in (-1, 1):
                add_cyl_t(bm_fw_end, fx, fy, rz0 + s * 0.285, 0.074, 0.074, 0.012, axis="Z", segs=7)

    finish_mesh_object("Cabin_Porch_Timber", bm_deck, mats["timber_dark"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Porch_Rails", bm_rail, mats["log"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Porch_Stone", bm_stone, mats["stone"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Firewood_Bark", bm_fw, mats["firewood"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Firewood_End", bm_fw_end, mats["log_end"], smooth=True, collection=col)


def build_door_windows_and_lantern(col, mats):
    bm_trim = bmesh.new()
    bm_door = bmesh.new()
    bm_glass = bmesh.new()
    bm_shutter = bmesh.new()
    bm_brass = bmesh.new()
    bm_lantern_glow = bmesh.new()
    bm_iron = bmesh.new()

    # Recessed paneled timber door
    add_box_t(bm_trim, 0.0, 1.62, 2.13, 1.28, 2.20, 0.22, bevel_amt=0.015)
    add_box_t(bm_door, 0.0, 1.56, 2.18, 1.02, 2.02, 0.10)
    # Raised bevel door panels (2x2 + arched top accent)
    for py in (1.06, 1.78):
        for px in (-0.23, 0.23):
            add_box_t(bm_door, px, py, 2.24, 0.34, 0.56, 0.04, bevel_amt=0.01)
    # Iron strap hinges + brass handle
    for hy in (1.06, 1.94):
        add_box_t(bm_iron, -0.34, hy, 2.255, 0.32, 0.045, 0.018)
    add_box_t(bm_brass, 0.36, 1.48, 2.245, 0.07, 0.18, 0.016)
    add_cyl_t(bm_brass, 0.36, 1.48, 2.30, 0.048, 0.048, 0.06, axis="Z", segs=10)

    # Deep mullioned glowing windows + wooden shutters
    windows = [
        (-1.68, 2.10, 2.17, 0.0),
        (1.68, 2.10, 2.17, 0.0),
        (2.68, 2.10, 0.0, math.pi * 0.5),
        (-2.68, 2.10, 0.40, -math.pi * 0.5),
    ]
    for wx, wy, wz, ry in windows:
        nx = math.sin(ry)
        nz = math.cos(ry)
        tx = math.cos(ry)
        tz = -math.sin(ry)

        def w_pt(lx, ly, lz):
            return (wx + lx * tx + lz * nx, wy + ly, wz + lx * tz + lz * nz)

        # Deep outer timber casing
        add_box_t(bm_trim, *w_pt(0, 0, 0), 1.18, 1.18, 0.16, rot_euler=(0, ry, 0), bevel_amt=0.012)
        # Warm glowing glass pane recessed inside
        add_box_t(bm_glass, *w_pt(0, 0, 0.045), 0.94, 0.94, 0.06, rot_euler=(0, ry, 0))
        # Mullions (cross + thin muntins)
        add_box_t(bm_trim, *w_pt(0, 0, 0.085), 0.98, 0.06, 0.07, rot_euler=(0, ry, 0))
        add_box_t(bm_trim, *w_pt(0, 0, 0.085), 0.06, 0.98, 0.07, rot_euler=(0, ry, 0))
        # Projecting timber sill & lintel header
        add_box_t(bm_trim, *w_pt(0, -0.59, 0.07), 1.30, 0.09, 0.28, rot_euler=(0, ry, 0), bevel_amt=0.012)
        add_box_t(bm_trim, *w_pt(0, 0.62, 0.04), 1.28, 0.11, 0.22, rot_euler=(0, ry, 0), bevel_amt=0.012)

        # Planked wooden shutters flanking each window
        for side in (-1, 1):
            add_box_t(bm_shutter, *w_pt(side * 0.78, 0, 0.025), 0.34, 1.08, 0.055, rot_euler=(0, ry, 0), bevel_amt=0.008)
            for l_y in (-0.34, 0.34):
                add_box_t(bm_shutter, *w_pt(side * 0.78, l_y, 0.06), 0.32, 0.08, 0.025, rot_euler=(0, ry, 0))

    # Ornate brass hanging porch lantern (0.76, 2.74, 3.55)
    lx, ly, lz = 0.76, 2.74, 3.55
    add_cyl_t(bm_brass, lx, ly + 0.16, lz, 0.016, 0.016, 0.28, axis="Y", segs=6)
    add_cyl_t(bm_brass, lx, ly + 0.02, lz, 0.17, 0.04, 0.12, axis="Y", segs=6)
    add_cyl_t(bm_lantern_glow, lx, ly - 0.16, lz, 0.085, 0.105, 0.24, axis="Y", segs=6)
    add_cyl_t(bm_brass, lx, ly - 0.30, lz, 0.06, 0.12, 0.07, axis="Y", segs=6)
    for k in range(4):
        a = k * math.pi * 0.5 + math.pi * 0.25
        add_cyl_t(bm_brass, lx + math.cos(a) * 0.105, ly - 0.16, lz + math.sin(a) * 0.105,
                  0.010, 0.010, 0.26, axis="Y", segs=5)

    finish_mesh_object("Cabin_Door_Trim", bm_trim, mats["timber_dark"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Door_Panel", bm_door, mats["door"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Windows_Glow", bm_glass, mats["window_glow"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Shutters", bm_shutter, mats["shutter"], smooth=False, collection=col)
    finish_mesh_object("Cabin_Hardware_Brass", bm_brass, mats["brass"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Lantern_Glow", bm_lantern_glow, mats["lantern_glow"], smooth=True, collection=col)
    finish_mesh_object("Cabin_Hardware_Iron", bm_iron, mats["iron"], smooth=False, collection=col)


def setup_studio(col):
    # Key sun light
    key_data = bpy.data.lights.new("Studio_Key", type="SUN")
    key_data.energy = 3.6
    key_data.color = (1.0, 0.94, 0.84)
    key_obj = bpy.data.objects.new("Studio_Key", key_data)
    key_obj.rotation_euler = Euler((math.radians(52), 0.0, math.radians(-38)), "XYZ")
    col.objects.link(key_obj)

    # Cool alpine sky fill
    fill_data = bpy.data.lights.new("Studio_Fill", type="AREA")
    fill_data.energy = 420.0
    fill_data.size = 10.0
    fill_data.color = (0.76, 0.88, 1.0)
    fill_obj = bpy.data.objects.new("Studio_Fill", fill_data)
    fill_obj.location = Vector(t2b(-8.5, 6.0, 7.5))
    direction = Vector(t2b(0.0, 2.2, 0.0)) - fill_obj.location
    fill_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    col.objects.link(fill_obj)

    # Warm hearth rim light
    rim_data = bpy.data.lights.new("Studio_Rim", type="POINT")
    rim_data.energy = 260.0
    rim_data.color = (1.0, 0.72, 0.36)
    rim_obj = bpy.data.objects.new("Studio_Rim", rim_data)
    rim_obj.location = Vector(t2b(0.76, 2.4, 3.8))
    col.objects.link(rim_obj)

    # Front 3/4 hero camera
    cam_data = bpy.data.cameras.new("Cam_Front34")
    cam_data.lens = 35.0
    cam_obj = bpy.data.objects.new("Cam_Front34", cam_data)
    cam_obj.location = Vector(t2b(7.8, 5.2, 10.6))
    cam_dir = Vector(t2b(0.0, 2.6, 0.4)) - cam_obj.location
    cam_obj.rotation_euler = cam_dir.to_track_quat("-Z", "Y").to_euler()
    col.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    # Subtle alpine world background
    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.48, 0.64, 0.82, 1.0)
        bg.inputs["Strength"].default_value = 0.75


def main():
    os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
    os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
    clear_scene()

    rng = random.Random(42)
    mesh_col = bpy.data.collections.new("Cabin_Export")
    studio_col = bpy.data.collections.new("Studio")
    bpy.context.scene.collection.children.link(mesh_col)
    bpy.context.scene.collection.children.link(studio_col)

    mats = {
        "stone": make_mat("Cabin_Stone", (0.45, 0.48, 0.52), roughness=0.86),
        "mortar": make_mat("Cabin_Mortar", (0.20, 0.21, 0.23), roughness=0.96),
        "log": make_mat("Cabin_CedarLog", (0.48, 0.26, 0.13), roughness=0.72),
        "log_end": make_mat("Cabin_LogEnd", (0.68, 0.48, 0.30), roughness=0.86),
        "chink": make_mat("Cabin_Chinking", (0.14, 0.08, 0.04), roughness=0.95),
        "timber_dark": make_mat("Cabin_TimberDark", (0.18, 0.10, 0.055), roughness=0.78),
        "roof": make_mat("Cabin_RoofShake", (0.22, 0.14, 0.09), roughness=0.84),
        "snow": make_mat("Cabin_WinterSnow", (0.94, 0.97, 1.0), roughness=0.62),
        "icicle": make_mat("Cabin_Icicle", (0.86, 0.95, 1.0), roughness=0.08, metallic=0.12, alpha=0.82, transmission=0.65, ior=1.31),
        "door": make_mat("Cabin_DoorWood", (0.36, 0.11, 0.045), roughness=0.56),
        "shutter": make_mat("Cabin_ShutterForest", (0.10, 0.24, 0.18), roughness=0.72),
        "window_glow": make_mat("Cabin_WindowGlow", (1.0, 0.72, 0.30), roughness=0.14, emission=(1.0, 0.62, 0.16), emission_strength=2.2),
        "brass": make_mat("Cabin_Brass", (0.82, 0.62, 0.26), roughness=0.28, metallic=0.88),
        "iron": make_mat("Cabin_Iron", (0.14, 0.14, 0.16), roughness=0.45, metallic=0.80),
        "lantern_glow": make_mat("Cabin_LanternGlow", (1.0, 0.88, 0.60), roughness=0.15, emission=(1.0, 0.70, 0.24), emission_strength=3.2),
        "firewood": make_mat("Cabin_Firewood", (0.36, 0.20, 0.10), roughness=0.90),
    }
    add_procedural_bump_to_mat(mats["stone"], scale=16.0, strength=0.22)
    add_procedural_bump_to_mat(mats["log"], scale=24.0, strength=0.14)
    add_procedural_bump_to_mat(mats["roof"], scale=28.0, strength=0.18)

    build_foundation_and_chimney(mesh_col, mats, rng)
    build_logs_and_gables(mesh_col, mats)
    build_roof_and_snow(mesh_col, mats, rng)
    build_porch_and_trim(mesh_col, mats)
    build_door_windows_and_lantern(mesh_col, mats)
    setup_studio(studio_col)

    # Select ONLY exportable cabin meshes (exclude studio lights & cameras)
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
    print(f"[build_cedar_cabin] Saved {BLEND_OUT}")
    print(f"[build_cedar_cabin] Exported {GLB_OUT} ({size_bytes} bytes, {total_tris} tris)")
    return {"blend": BLEND_OUT, "glb": GLB_OUT, "bytes": size_bytes, "tris": total_tris,
            "objects": [o.name for o in mesh_col.objects if o.type == "MESH"]}


if __name__ == "__main__":
    main()
