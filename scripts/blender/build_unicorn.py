"""
Blender 5.3 Standalone Script: Semi-Realistic Arabian/Andalusian Unicorn
Generates:
  - /Users/nshah/.gemini/antigravity/scratch/bc-winter-quest/assets/blender/unicorn.blend
  - /Users/nshah/.gemini/antigravity/scratch/bc-winter-quest/public/models/unicorn.glb

Coordinate mapping: Three.js (+X right, +Y up, +Z forward) -> Blender (+X right, -Z forward, +Y up)
  t2b(x, y, z) = (x, -z, y)
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = "/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest"
BLEND_PATH = os.path.join(REPO_ROOT, "assets", "blender", "unicorn.blend")
GLB_PATH = os.path.join(REPO_ROOT, "public", "models", "unicorn.glb")

os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)

BODY_BASE_Y = 0.84


def t2b(x, y, z):
    """Proper right-handed rotation from Three.js (+Y up, +Z fwd) to Blender (+Z up, -Y fwd)."""
    return Vector((x, -z, y))


def clear_scene():
    """Safely clear scene without calling read_factory_settings() (preserves MCP add-on)."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col, do_unlink=True)
    try:
        bpy.data.orphans_purge(do_recursive=True)
    except Exception:
        pass


def ensure_collection(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_to_collection(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def make_material(name, base_color=(0.95, 0.96, 0.98, 1.0), roughness=0.5, metallic=0.0,
                  emission=(0.0, 0.0, 0.0, 1.0), emission_strength=0.0, alpha=1.0,
                  coat_weight=0.0, sheen_weight=0.0):
    if name in bpy.data.materials:
        mat = bpy.data.materials[name]
    else:
        mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = base_color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = coat_weight
        if "Sheen Weight" in bsdf.inputs:
            bsdf.inputs["Sheen Weight"].default_value = sheen_weight
    if alpha < 0.99:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    return mat


def finalize_mesh_obj(name, bm, pivot_t, mat_list, col, smooth=True, subsurf_levels=0,
                      auto_uv=True, recalc_normals=True):
    """Create a Blender object from a bmesh authored in Three.js-relative local coords (converted via t2b)."""
    if recalc_normals:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    obj.location = t2b(*pivot_t)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)
    link_to_collection(obj, col)

    for m in mat_list:
        obj.data.materials.append(m)

    if auto_uv and not mesh.uv_layers:
        uv_layer = mesh.uv_layers.new(name="UVMap")
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                v = mesh.vertices[mesh.loops[li].vertex_index].co
                # Clean cylindrical/triplanar fallback UV
                ang = math.atan2(v.x, -v.y) / (2.0 * math.pi) + 0.5
                uv_layer.data[li].uv = (ang, v.z * 1.6 + 0.5)

    if subsurf_levels > 0:
        mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
        mod.levels = subsurf_levels
        mod.render_levels = subsurf_levels
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.select_set(False)

    return obj


def loft_rings(bm, rings, close_start=False, close_end=False, mat_index=0, uv_layer=None,
               u_scale=1.0, v_scale=1.0, v_vals=None):
    """Loft a sequence of equal-length 3D vertex rings (in Blender coords) with quads and optional UVs."""
    n_rings = len(rings)
    n_seg = len(rings[0])
    vert_rings = []
    for ring in rings:
        vert_rings.append([bm.verts.new(p) for p in ring])

    faces = []
    for i in range(n_rings - 1):
        v0 = v_vals[i] if v_vals else i / max(1, n_rings - 1)
        v1 = v_vals[i + 1] if v_vals else (i + 1) / max(1, n_rings - 1)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            a = vert_rings[i][j]
            b = vert_rings[i][jn]
            c = vert_rings[i + 1][jn]
            d = vert_rings[i + 1][j]
            try:
                f = bm.faces.new((a, b, c, d))
                f.material_index = mat_index
                f.smooth = True
                if uv_layer is not None:
                    u0 = (j / n_seg) * u_scale
                    u1 = ((j + 1) / n_seg) * u_scale
                    f.loops[0][uv_layer].uv = (u0, v0 * v_scale)
                    f.loops[1][uv_layer].uv = (u1, v0 * v_scale)
                    f.loops[2][uv_layer].uv = (u1, v1 * v_scale)
                    f.loops[3][uv_layer].uv = (u0, v1 * v_scale)
                faces.append(f)
            except ValueError:
                pass

    if close_start:
        center = sum((v.co for v in vert_rings[0]), Vector()) / n_seg
        vc = bm.verts.new(center)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                f = bm.faces.new((vc, vert_rings[0][jn], vert_rings[0][j]))
                f.material_index = mat_index
                f.smooth = True
                if uv_layer is not None:
                    for lp in f.loops:
                        lp[uv_layer].uv = (0.5, 0.0)
                faces.append(f)
            except ValueError:
                pass

    if close_end:
        center = sum((v.co for v in vert_rings[-1]), Vector()) / n_seg
        vc = bm.verts.new(center)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                f = bm.faces.new((vc, vert_rings[-1][j], vert_rings[-1][jn]))
                f.material_index = mat_index
                f.smooth = True
                if uv_layer is not None:
                    for lp in f.loops:
                        lp[uv_layer].uv = (0.5, 1.0)
                faces.append(f)
            except ValueError:
                pass

    return vert_rings, faces


def build_catmull_curve_points(ctrl, samples):
    """Evaluate a Catmull-Rom spline in 3D from a list of Vectors."""
    pts = [Vector(p) for p in ctrl]
    n = len(pts)
    if n < 2:
        return pts
    ext = [pts[0] + (pts[0] - pts[1])] + pts + [pts[-1] + (pts[-1] - pts[-2])]
    out = []
    segs = n - 1
    for i in range(samples + 1):
        gt = (i / samples) * segs
        idx = min(segs - 1, int(gt))
        t = gt - idx
        p0, p1, p2, p3 = ext[idx], ext[idx + 1], ext[idx + 2], ext[idx + 3]
        t2 = t * t
        t3 = t2 * t
        val = 0.5 * (
            (2.0 * p1)
            + (-p0 + p2) * t
            + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
            + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
        )
        out.append(val)
    return out


def frame_from_tangent(tangent, up_hint=Vector((0, 0, 1))):
    t = tangent.normalized()
    if abs(t.dot(up_hint)) > 0.96:
        up_hint = Vector((1, 0, 0))
    right = t.cross(up_hint).normalized()
    up = right.cross(t).normalized()
    return right, up, t


def build_ribbon_lock(bm, ctrl_t, widths, thicknesses, n_len=14, n_prof=8, mat_index=0, uv_layer=None):
    """
    Build a sculpted elliptical hair ribbon-lock with a subtle center ridge
    and curled tapered tip along a Catmull-Rom curve in Three.js-local coordinates.
    """
    pts_b = [t2b(*p) for p in ctrl_t]
    sampled = build_catmull_curve_points(pts_b, n_len)
    rings = []
    for i, p in enumerate(sampled):
        t = i / n_len
        if i == 0:
            tan = sampled[1] - sampled[0]
        elif i == n_len:
            tan = sampled[-1] - sampled[-2]
        else:
            tan = sampled[i + 1] - sampled[i - 1]
        right, up, _ = frame_from_tangent(tan, Vector((1, 0, 0)) if abs(tan.normalized().x) < 0.85 else Vector((0, 0, 1)))
        w = max(0.0025, widths(t))
        th = max(0.0020, thicknesses(t))
        ring = []
        for j in range(n_prof):
            ang = (j / n_prof) * 2.0 * math.pi
            cx = math.cos(ang)
            sy = math.sin(ang)
            # Subtle sculpted central hair ridge on both top and bottom faces
            ridge = 1.0 + 0.18 * (abs(sy) ** 2.2) * (1.0 - t * 0.5)
            pos = p + right * (cx * w) + up * (sy * th * ridge)
            ring.append(pos)
        rings.append(ring)
    loft_rings(bm, rings, close_start=True, close_end=True, mat_index=mat_index, uv_layer=uv_layer)


# ---------------------------------------------------------------------------
# 1. Sculpted Equine Torso + Conformal Flank Tattoo Shells
# ---------------------------------------------------------------------------
def build_torso(col, coat_mat, tattoo_mat):
    """
    Multi-ring lofted Arabian/Andalusian equine torso around pivot (0, 0.84, 0):
    muscular chest/pectorals, raised withers, gentle saddle hollow, ribcage taper,
    rounded croup & hindquarters.
    """
    pivot = (0.0, BODY_BASE_Y, 0.0)
    # Each profile station: (z_three, y_center_local, rx, ry_top, ry_bot, chest_crease, withers_boost, croup_flat)
    stations = [
        (-0.555, 0.045, 0.025, 0.025, 0.025, 0.0, 0.0, 0.0),
        (-0.520, 0.048, 0.125, 0.115, 0.110, 0.0, 0.0, 0.0),
        (-0.465, 0.052, 0.195, 0.182, 0.178, 0.0, 0.0, 0.02),
        (-0.395, 0.055, 0.238, 0.224, 0.222, 0.0, 0.0, 0.03),
        (-0.310, 0.052, 0.258, 0.242, 0.246, 0.0, 0.0, 0.025),
        (-0.215, 0.038, 0.252, 0.226, 0.252, 0.0, 0.0, 0.015),
        (-0.110, 0.020, 0.238, 0.206, 0.248, 0.0, 0.0, 0.0),
        (0.000, 0.012, 0.230, 0.196, 0.244, 0.0, 0.0, 0.0),    # Saddle hollow
        (0.110, 0.020, 0.240, 0.214, 0.250, 0.0, 0.020, 0.0),
        (0.215, 0.034, 0.255, 0.240, 0.254, 0.0, 0.045, 0.0),
        (0.300, 0.038, 0.264, 0.248, 0.252, 0.0, 0.052, 0.0),  # Withers & shoulder
        (0.385, 0.018, 0.246, 0.224, 0.240, 0.014, 0.025, 0.0),
        (0.460, -0.008, 0.202, 0.184, 0.196, 0.022, 0.0, 0.0), # Pectorals
        (0.518, -0.015, 0.125, 0.112, 0.118, 0.014, 0.0, 0.0),
        (0.548, -0.015, 0.024, 0.022, 0.022, 0.0, 0.0, 0.0),
    ]
    n_seg = 22
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rings = []
    v_vals = []
    for z_t, yc, rx, ry_top, ry_bot, chest_crease, withers_boost, croup_flat in stations:
        ring = []
        v_vals.append((z_t + 0.555) / 1.103)
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi  # 0 = top(+Y), pi/2 = +X, pi = bottom(-Y)
            sx = math.sin(ang)
            cy = math.cos(ang)
            x = sx * rx
            y = yc + (cy * ry_top if cy >= 0 else cy * ry_bot)

            # Subtle dorsal withers ridge & croup roundness
            if cy > 0.65:
                d = (cy - 0.65) / 0.35
                y += withers_boost * (d ** 1.4)
                y -= croup_flat * 0.18 * (d ** 1.8)
            # Subtle spine groove along hindquarters
            if croup_flat > 0 and cy > 0.85:
                y -= croup_flat * 0.12 * ((cy - 0.85) / 0.15)
            # Subtle pectoral cleft at front chest
            if chest_crease > 0 and cy < 0.25 and abs(sx) < 0.35:
                c = (1.0 - abs(sx) / 0.35) * (0.25 - cy) / 1.25
                z_local = z_t - chest_crease * c
            else:
                z_local = z_t
            # Slight ribcage fullness on sides
            if abs(sx) > 0.7 and -0.25 < z_t < 0.25:
                x += math.copysign(0.010 * (1.0 - abs(z_t) / 0.25), sx)

            ring.append(t2b(x, y, z_local))
        rings.append(ring)

    loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv_layer, v_vals=v_vals)
    torso = finalize_mesh_obj("Unicorn_Torso", bm, pivot, [coat_mat], col, smooth=True, subsurf_levels=0, auto_uv=False)

    # Derive conformal side tattoo shells directly from the sculpted torso geometry!
    z_min, z_max = -0.49, 0.46
    y_min, y_max = -0.17, 0.24
    offset = 0.0055

    def build_tattoo_shell(side_name, side_sign):
        tbm = bmesh.new()
        t_uv = tbm.loops.layers.uv.new("UVMap")
        # Build a clean conformal grid sampled from torso vertices via raycast against torso mesh
        depsgraph = bpy.context.evaluated_depsgraph_get()
        torso_eval = torso.evaluated_get(depsgraph)

        nz = 16
        ny = 10
        grid = []
        for iz in range(nz + 1):
            u = iz / nz
            z_t = z_min + (z_max - z_min) * u
            row = []
            for iy in range(ny + 1):
                v = iy / ny
                # Curved vertical span hugs the torso belly-to-back contour
                y_t = y_min + (y_max - y_min) * v
                # Ray origin outside torso flank pointing inward toward midline
                orig_local = t2b(side_sign * 0.60, y_t, z_t)
                dir_local = t2b(-side_sign, 0.0, 0.0).normalized()
                hit, loc, norm, _ = torso_eval.ray_cast(orig_local, dir_local, distance=1.0)
                if hit:
                    p = loc + norm.normalized() * offset
                else:
                    # Fallback near ends
                    p = t2b(side_sign * 0.16, y_t, z_t)
                vert = tbm.verts.new(p)
                row.append((vert, u, v, hit))
            grid.append(row)

        for iz in range(nz):
            for iy in range(ny):
                a, ua, va, ha = grid[iz][iy]
                b, ub, vb, hb = grid[iz + 1][iy]
                c, uc, vc, hc = grid[iz + 1][iy + 1]
                d, ud, vd, hd = grid[iz][iy + 1]
                if not (ha and hb and hc and hd):
                    continue
                try:
                    if side_sign > 0:
                        f = tbm.faces.new((a, b, c, d))
                        f.loops[0][t_uv].uv = (ua, va)
                        f.loops[1][t_uv].uv = (ub, vb)
                        f.loops[2][t_uv].uv = (uc, vc)
                        f.loops[3][t_uv].uv = (ud, vd)
                    else:
                        f = tbm.faces.new((d, c, b, a))
                        f.loops[0][t_uv].uv = (ud, vd)
                        f.loops[1][t_uv].uv = (uc, vc)
                        f.loops[2][t_uv].uv = (ub, vb)
                        f.loops[3][t_uv].uv = (ua, va)
                    f.material_index = 0
                    f.smooth = True
                except ValueError:
                    pass

        # Remove unused vertices from non-hit regions
        for v in list(tbm.verts):
            if not v.link_faces:
                tbm.verts.remove(v)

        return finalize_mesh_obj(
            side_name, tbm, pivot, [tattoo_mat], col,
            smooth=True, subsurf_levels=0, auto_uv=False, recalc_normals=False
        )

    tattoo_l = build_tattoo_shell("Unicorn_Tattoo_L", -1.0)
    tattoo_r = build_tattoo_shell("Unicorn_Tattoo_R", 1.0)
    return torso, tattoo_l, tattoo_r


# ---------------------------------------------------------------------------
# 2. Sculpted Arched S-Neck
# ---------------------------------------------------------------------------
def build_neck(col, coat_mat):
    """Pivot (0, 0.94, 0.34). Centered ball-joint root rotates cleanly inside torso even when grazing."""
    pivot = (0.0, 0.94, 0.34)
    ctrl_local = [
        (0.0, -0.05, -0.02),   # Centered near pivot for zero protrusion at high grazing pitch
        (0.0, 0.03, 0.02),
        (0.0, 0.18, 0.09),
        (0.0, 0.39, 0.17),
        (0.0, 0.56, 0.24),     # Smooth throatlatch / poll junction
        (0.0, 0.61, 0.27),     # Tuck slightly inside head jowl
    ]
    pts_b = [t2b(*p) for p in ctrl_local]
    n_len = 14
    n_seg = 16
    sampled = build_catmull_curve_points(pts_b, n_len)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings = []
    for i, p in enumerate(sampled):
        t = i / n_len
        if i == 0:
            tan = sampled[1] - sampled[0]
        elif i == n_len:
            tan = sampled[-1] - sampled[-2]
        else:
            tan = sampled[i + 1] - sampled[i - 1]
        right, up, _ = frame_from_tangent(tan, Vector((0, 0, 1)))
        # Smooth rounded ball-joint taper at base (0.82x -> 1.0x across t=0..0.18)
        base_scale = 0.82 + 0.18 * math.sin(min(1.0, t / 0.18) * (math.pi * 0.5))
        rx = (0.190 * (1.0 - t * 0.46) + math.sin(t * math.pi) * 0.012) * base_scale
        ry_front = (0.220 * (1.0 - t * 0.50)) * base_scale
        ry_back = (0.232 * (1.0 - t * 0.48) + math.sin(t * math.pi) * 0.036) * base_scale
        # Gently round the very tip tucked into the head
        if t > 0.86:
            tip_t = (t - 0.86) / 0.14
            rx *= (1.0 - tip_t * 0.26)
            ry_front *= (1.0 - tip_t * 0.26)
            ry_back *= (1.0 - tip_t * 0.26)
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi
            sx = math.sin(ang)
            cy = math.cos(ang)
            r_vert = ry_back if cy >= 0 else ry_front
            crest_pinch = 1.0 - 0.16 * (max(0.0, cy) ** 2.0)
            pos = p + right * (sx * rx * crest_pinch) + up * (cy * r_vert)
            ring.append(pos)
        rings.append(ring)

    loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv_layer)
    return finalize_mesh_obj("Unicorn_Neck", bm, pivot, [coat_mat], col, smooth=True, subsurf_levels=0, auto_uv=False)


# ---------------------------------------------------------------------------
# 3. Sculpted Arabian/Andalusian Equine Head
# ---------------------------------------------------------------------------
def build_head(col, coat_mat, snout_mat, nostril_mat):
    """
    Pivot (0, 1.50, 0.60). Mats: 0=Coat, 1=Snout, 2=Nostril.
    Poll, subtle Arabian nasal dish, brow ridge & eye sockets, cheekbones/jowl,
    velvety muzzle, flared nostrils, sculpted lips & chin.
    """
    pivot = (0.0, 1.50, 0.60)
    # Stations from back of poll (z=-0.16) to muzzle tip (z=+0.435)
    # (z, yc, rx, ry_top, ry_bot, mat_id, cheek_bulge, dish, socket_depth)
    stations = [
        (-0.165, 0.045, 0.028, 0.028, 0.028, 0, 0.0, 0.0, 0.0),
        (-0.130, 0.032, 0.105, 0.112, 0.112, 0, 0.012, 0.0, 0.0),
        (-0.065, 0.020, 0.138, 0.138, 0.145, 0, 0.026, 0.0, 0.0),  # Full rounded jowl
        (0.010, 0.012, 0.146, 0.138, 0.148, 0, 0.022, 0.0, 0.0),   # Cheekbone
        (0.085, 0.008, 0.136, 0.128, 0.126, 0, 0.008, 0.0, 0.016), # Brow & eye socket
        (0.150, -0.012, 0.116, 0.106, 0.104, 0, 0.0, 0.006, 0.014),
        (0.215, -0.040, 0.094, 0.082, 0.084, 0, 0.0, 0.014, 0.0),  # Subtle Arabian dish
        (0.285, -0.068, 0.082, 0.072, 0.076, 1, 0.0, 0.008, 0.0),  # Transition to muzzle
        (0.350, -0.092, 0.078, 0.068, 0.072, 1, 0.0, 0.0, 0.0),    # Velvety muzzle
        (0.405, -0.104, 0.064, 0.056, 0.054, 1, 0.0, 0.0, 0.0),
        (0.432, -0.106, 0.030, 0.028, 0.026, 1, 0.0, 0.0, 0.0),
    ]
    n_seg = 20
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rings = []
    for z_t, yc, rx, ry_top, ry_bot, _mat, cheek, dish, sock in stations:
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi
            sx = math.sin(ang)
            cy = math.cos(ang)
            x = sx * rx
            y = yc + (cy * ry_top if cy >= 0 else cy * ry_bot)
            z_mod = z_t

            # Subtle Arabian nasal dish on bridge
            if dish > 0 and cy > 0.35:
                y -= dish * ((cy - 0.35) / 0.65)
            # Defined jaw/cheekbone fullness
            if cheek > 0 and -0.55 < cy < 0.15 and abs(sx) > 0.5:
                x += math.copysign(cheek * (abs(sx) - 0.5) / 0.5, sx)
            # Recessed eye sockets for glossy Three.js eyes
            if sock > 0 and 0.05 < cy < 0.55 and abs(sx) > 0.68:
                x -= math.copysign(sock * ((abs(sx) - 0.68) / 0.32), sx)
            # Subtle brow ridge above eye socket
            if sock > 0 and 0.52 <= cy < 0.80 and abs(sx) > 0.45:
                x += math.copysign(0.008, sx)
                y += 0.008

            ring.append(t2b(x, y, z_mod))
        rings.append(ring)

    vert_rings, faces = loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv_layer)
    # Assign Snout material to front muzzle rings
    for f in faces:
        avg_y_bl = sum(v.co.y for v in f.verts) / len(f.verts)
        # Three.js z = -Blender y
        if -avg_y_bl > 0.275:
            f.material_index = 1

    # Add sculpted flared nostrils & gentle smile line (mat_index=2)
    for side in (-1.0, 1.0):
        res = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=1.0)
        for v in res["verts"]:
            p = Vector((v.co.x * 0.015, v.co.y * 0.022, v.co.z * 0.011))
            # Slight nostril angle
            rot = Euler((0.0, 0.0, side * -0.32), "XYZ").to_matrix()
            p = rot @ p
            p += Vector((side * 0.044, -0.088, 0.402))
            v.co = t2b(p.x, p.y, p.z)
        for f in bm.faces:
            if all(v in res["verts"] for v in f.verts):
                f.material_index = 2
                f.smooth = True

    # Sculpted lip crease
    smile_ctrl = [
        (-0.044, -0.132, 0.358),
        (0.0, -0.142, 0.398),
        (0.044, -0.132, 0.358),
    ]
    build_ribbon_lock(
        bm, smile_ctrl,
        widths=lambda t: 0.0055,
        thicknesses=lambda t: 0.0045,
        n_len=8, n_prof=6, mat_index=2, uv_layer=uv_layer
    )

    return finalize_mesh_obj(
        "Unicorn_Head", bm, pivot, [coat_mat, snout_mat, nostril_mat],
        col, smooth=True, subsurf_levels=0, auto_uv=False
    )


# ---------------------------------------------------------------------------
# 4. Cupped Tapered Equine Ears
# ---------------------------------------------------------------------------
def build_ear(side_sign, col, coat_mat, inner_ear_mat):
    name = "Unicorn_Ear_L" if side_sign < 0 else "Unicorn_Ear_R"
    pivot = (side_sign * 0.088, 1.662, 0.572)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rot = Euler((0.18, side_sign * 0.24, -side_sign * 0.22), "XYZ").to_matrix()

    n_h = 8
    n_seg = 14
    rings = []
    for i in range(n_h + 1):
        t = i / n_h
        y = -0.02 + t * 0.195
        rx = 0.042 * (1.0 - t * 0.88) * (1.0 + math.sin(t * math.pi) * 0.22)
        rz = 0.036 * (1.0 - t * 0.88)
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi
            lx = math.sin(ang) * rx
            lz = math.cos(ang) * rz
            # Cup forward face inward
            if lz > 0:
                lz *= 0.28
            lz -= math.sin(t * math.pi) * 0.015
            p = rot @ Vector((lx, y, lz))
            ring.append(t2b(p.x, p.y, p.z))
        rings.append(ring)

    _, faces = loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv_layer)

    # Mark concave inner front faces with InnerEar material
    for f in faces:
        avg_local = sum((Vector((v.co.x, v.co.z, -v.co.y)) for v in f.verts), Vector()) / len(f.verts)
        unrot = rot.transposed() @ avg_local
        if unrot.z > -0.002 and 0.02 < unrot.y < 0.15 and abs(unrot.x) < 0.028:
            f.material_index = 1

    return finalize_mesh_obj(name, bm, pivot, [coat_mat, inner_ear_mat], col, smooth=True, auto_uv=False)


# ---------------------------------------------------------------------------
# 5. Articulated 2-Joint Equine Legs & Beveled Hooves (world y = 0)
# ---------------------------------------------------------------------------
def build_leg(side_name, x, z, is_hind, col, coat_mat, hoof_mat):
    upper_pivot = (x, 0.76, z)
    lower_z = z + (-0.065 if is_hind else 0.006)
    lower_pivot = (x, 0.42, lower_z)

    # --- Upper leg (forearm / gaskin-thigh) ---
    bm_u = bmesh.new()
    uv_u = bm_u.loops.layers.uv.new("UVMap")
    if is_hind:
        stations_u = [
            (0.11, -0.032, 0.095, 0.118),
            (0.02, -0.028, 0.112, 0.132),
            (-0.08, -0.038, 0.092, 0.108),
            (-0.19, -0.048, 0.068, 0.078),
            (-0.29, -0.058, 0.054, 0.062),
            (-0.340, -0.065, 0.052, 0.058),
            (-0.365, -0.065, 0.044, 0.048),  # Rounded overlap into hock cap
        ]
    else:
        stations_u = [
            (0.10, 0.000, 0.084, 0.098),
            (0.02, 0.000, 0.092, 0.108),
            (-0.08, 0.002, 0.076, 0.088),
            (-0.19, 0.004, 0.058, 0.064),
            (-0.29, 0.005, 0.049, 0.052),
            (-0.340, 0.006, 0.048, 0.052),
            (-0.365, 0.006, 0.040, 0.044),  # Rounded overlap into knee cap
        ]
    n_seg = 12
    rings_u = []
    for y_t, z_off, rx, rz in stations_u:
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi
            ring.append(t2b(math.sin(ang) * rx, y_t, z_off + math.cos(ang) * rz))
        rings_u.append(ring)
    loft_rings(bm_u, rings_u, close_start=True, close_end=True, mat_index=0, uv_layer=uv_u)
    upper_obj = finalize_mesh_obj(f"Unicorn_Leg{side_name}_Upper", bm_u, upper_pivot, [coat_mat], col, smooth=True, auto_uv=False)

    # --- Lower leg (carpus/hock -> slender cannon -> fetlock -> sloped pastern -> beveled hoof at world y=0) ---
    # World y=0 is local y=-0.42 inside lower_pivot
    bm_l = bmesh.new()
    uv_l = bm_l.loops.layers.uv.new("UVMap")
    # Smooth overlapping rounded knee/hock joint cap at pivot (eliminates hard dark shading crease)
    cap_res = bmesh.ops.create_uvsphere(bm_l, u_segments=12, v_segments=8, radius=1.0)
    cap_rx = 0.054 if is_hind else 0.050
    cap_ry = 0.058 if is_hind else 0.054
    cap_rz = 0.060 if is_hind else 0.054
    for v in cap_res["verts"]:
        v.co = t2b(v.co.x * cap_rx, v.co.y * cap_ry, v.co.z * cap_rz)
    for f in bm_l.faces:
        if all(v in cap_res["verts"] for v in f.verts):
            f.material_index = 0
            f.smooth = True

    if is_hind:
        stations_l = [
            (0.030, 0.000, 0.044, 0.050, 0),   # Smooth tuck inside hock cap
            (-0.035, 0.008, 0.045, 0.052, 0),
            (-0.130, 0.022, 0.038, 0.043, 0),  # Cannon
            (-0.225, 0.034, 0.035, 0.040, 0),
            (-0.265, 0.040, 0.042, 0.045, 0),  # Fetlock joint
            (-0.305, 0.055, 0.036, 0.040, 0),  # Sloped pastern
            (-0.335, 0.068, 0.043, 0.048, 1),  # Coronet band / hoof top
            (-0.365, 0.072, 0.054, 0.062, 1),
            (-0.402, 0.074, 0.064, 0.074, 1),
            (-0.420, 0.074, 0.063, 0.072, 1),  # Flat sole touching world y=0
        ]
    else:
        stations_l = [
            (0.030, 0.000, 0.042, 0.046, 0),   # Smooth tuck inside knee cap
            (-0.035, 0.000, 0.042, 0.046, 0),
            (-0.130, 0.000, 0.036, 0.041, 0),  # Cannon
            (-0.225, 0.002, 0.034, 0.038, 0),
            (-0.265, 0.004, 0.041, 0.044, 0),  # Fetlock joint
            (-0.305, 0.019, 0.036, 0.040, 0),  # Sloped pastern
            (-0.335, 0.032, 0.043, 0.048, 1),  # Coronet band / hoof top
            (-0.365, 0.036, 0.054, 0.062, 1),
            (-0.402, 0.038, 0.064, 0.074, 1),
            (-0.420, 0.038, 0.063, 0.072, 1),  # Flat sole touching world y=0
        ]
    rings_l = []
    for y_t, z_off, rx, rz, _mat in stations_l:
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * 2.0 * math.pi
            ring.append(t2b(math.sin(ang) * rx, y_t, z_off + math.cos(ang) * rz))
        rings_l.append(ring)
    _, faces_l = loft_rings(bm_l, rings_l, close_start=True, close_end=True, mat_index=0, uv_layer=uv_l)
    for f in faces_l:
        avg_y_t = sum(v.co.z for v in f.verts) / len(f.verts)
        if avg_y_t < -0.332:
            f.material_index = 1

    # Feathered fetlock tufts draping gently over heel
    base_z = 0.028 if is_hind else -0.008
    for f_i in (-1, 0, 1):
        tuft_ctrl = [
            (f_i * 0.018, -0.225, base_z),
            (f_i * 0.024, -0.300, base_z - 0.034),
            (f_i * 0.015, -0.372, base_z - 0.060),
        ]
        build_ribbon_lock(
            bm_l, tuft_ctrl,
            widths=lambda t: 0.018 * (1.0 - t * 0.78),
            thicknesses=lambda t: 0.015 * (1.0 - t * 0.78),
            n_len=5, n_prof=5, mat_index=0, uv_layer=uv_l
        )

    lower_obj = finalize_mesh_obj(
        f"Unicorn_Leg{side_name}_Lower", bm_l, lower_pivot, [coat_mat, hoof_mat],
        col, smooth=True, auto_uv=False
    )
    return upper_obj, lower_obj


# ---------------------------------------------------------------------------
# 6. Sculpted Layered Mane, Forelock & Tail Ribbon-Locks
# ---------------------------------------------------------------------------
def build_mane_forelock_tail(col, mane_mats):
    neck_pivot = (0.0, 0.94, 0.34)
    head_pivot = (0.0, 1.50, 0.60)
    tail_pivot = (0.0, 0.98, -0.50)

    # 4 mane groups (Unicorn_Mane_0..3), each holding 4 sculpted ribbon-locks (16 total)
    mane_objs = []
    for g in range(4):
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        for k in range(4):
            idx = g + k * 4
            t = idx / 15.0
            side = -1.0 if idx % 3 == 0 else 1.0
            start_y = 0.56 - t * 0.54
            start_z = 0.16 - t * 0.25
            wave_len = 0.24 + (1.0 - abs(t - 0.45)) * 0.16 + (idx % 2) * 0.04
            ctrl = [
                (0.0, start_y + 0.035, start_z + 0.02),
                (side * 0.095, start_y - 0.015, start_z - 0.045),
                (side * (0.142 + (idx % 3) * 0.018), start_y - wave_len * 0.55, start_z - 0.105),
                (side * (0.108 + (idx % 2) * 0.026), start_y - wave_len, start_z - 0.165),
            ]
            build_ribbon_lock(
                bm, ctrl,
                widths=lambda u: 0.048 * (1.0 - u * 0.76) + math.sin(u * math.pi) * 0.014,
                thicknesses=lambda u: 0.020 * (1.0 - u * 0.76) + math.sin(u * math.pi) * 0.006,
                n_len=9, n_prof=6, mat_index=0, uv_layer=uv
            )
        mane_objs.append(finalize_mesh_obj(f"Unicorn_Mane_{g}", bm, neck_pivot, [mane_mats[g]], col, smooth=True, auto_uv=False))

    # 3 forelock groups (Unicorn_Forelock_0..2)
    forelock_objs = []
    for g in range(3):
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        for k in range(2):
            idx = g + k * 3
            spread = (idx - 2.5) * 0.030
            side = -1.0 if idx < 3 else 1.0
            ctrl = [
                (spread * 0.35, 0.162, 0.040),
                (spread + side * 0.022, 0.142, 0.140),
                (spread * 1.42 + side * 0.028, 0.070, 0.192),
                (spread * 1.60 + side * 0.022, -0.010, 0.210),
            ]
            build_ribbon_lock(
                bm, ctrl,
                widths=lambda u: 0.030 * (1.0 - u * 0.78),
                thicknesses=lambda u: 0.015 * (1.0 - u * 0.78),
                n_len=7, n_prof=6, mat_index=0, uv_layer=uv
            )
        forelock_objs.append(finalize_mesh_obj(f"Unicorn_Forelock_{g}", bm, head_pivot, [mane_mats[g]], col, smooth=True, auto_uv=False))

    # 4 tail groups (Unicorn_Tail_0..3), 3 rich locks each (12 total)
    tail_objs = []
    for g in range(4):
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        for k in range(3):
            idx = g + k * 4
            frac = idx / 11.0 - 0.5
            layer = (idx % 3) * 0.036
            length = 0.68 + (1.0 - abs(frac) * 1.4) * 0.20 + (idx % 2) * 0.05
            ctrl = [
                (frac * 0.04, 0.02, 0.0),
                (frac * 0.12, 0.04 - layer * 0.4, -0.16),
                (frac * 0.24 + math.sin(idx) * 0.030, -length * 0.42, -0.28 - layer),
                (frac * 0.20 - math.cos(idx) * 0.034, -length * 0.82, -0.24 - layer * 0.6),
                (frac * 0.15, -length, -0.34 - layer * 0.5),
            ]
            build_ribbon_lock(
                bm, ctrl,
                widths=lambda u: 0.048 * (1.0 - u * 0.78) + math.sin(u * math.pi) * 0.016,
                thicknesses=lambda u: 0.022 * (1.0 - u * 0.78) + math.sin(u * math.pi) * 0.008,
                n_len=10, n_prof=6, mat_index=0, uv_layer=uv
            )
        tail_objs.append(finalize_mesh_obj(f"Unicorn_Tail_{g}", bm, tail_pivot, [mane_mats[g]], col, smooth=True, auto_uv=False))

    return mane_objs, forelock_objs, tail_objs


# ---------------------------------------------------------------------------
# 7. Twisted 3-Flute Helical Spiral Crystal Horn (0.42 m along local +Y)
# ---------------------------------------------------------------------------
def build_horn(col, horn_mat):
    pivot = (0.0, 1.655, 0.695)
    height = 0.42
    base_r = 0.042
    turns = 5.5
    flutes = 3
    h_segs = 26
    r_segs = 18

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rings = []
    for i in range(h_segs + 1):
        t = i / h_segs
        y_t = t * height
        taper = (1.0 - t) ** 0.90
        twist = t * 2.0 * math.pi * turns
        ring = []
        for j in range(r_segs):
            u = j / r_segs
            theta = u * 2.0 * math.pi
            flute_wave = math.sin(theta * flutes - twist)
            ridge = 1.0 + flute_wave * 0.22 * (1.0 - t * 0.40)
            r = max(0.0025, base_r * taper * ridge)
            ring.append(t2b(math.cos(theta) * r, y_t, math.sin(theta) * r))
        rings.append(ring)

    loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv_layer)

    # Ornate coronet base ring
    coronet_rings = []
    c_maj = 0.043
    c_min = 0.011
    for i in range(10):
        phi = (i / 10) * 2.0 * math.pi
        cy = 0.008 + math.sin(phi) * c_min
        rr = c_maj + math.cos(phi) * c_min
        ring = [t2b(math.cos((j / 14) * 2.0 * math.pi) * rr, cy, math.sin((j / 14) * 2.0 * math.pi) * rr) for j in range(14)]
        coronet_rings.append(ring)
    # Close torus cleanly
    vr = [[bm.verts.new(p) for p in r] for r in coronet_rings]
    for i in range(10):
        inext = (i + 1) % 10
        for j in range(14):
            jn = (j + 1) % 14
            f = bm.faces.new((vr[i][j], vr[i][jn], vr[inext][jn], vr[inext][j]))
            f.material_index = 0
            f.smooth = True

    return finalize_mesh_obj("Unicorn_Horn", bm, pivot, [horn_mat], col, smooth=True, auto_uv=False)


# ---------------------------------------------------------------------------
# 8. Sculpted Accessories: Feathered Wings, Contoured Saddle, Knit Scarf
# ---------------------------------------------------------------------------
def build_wing(side_sign, col, wing_mat):
    """
    Lush swept-back Pegasus wing fan with muscular leading-edge arm and broad
    overlapping primary & covert blades (pivot (±0.20, 1.00, 0.12)).
    """
    name = "Unicorn_Wing_L" if side_sign < 0 else "Unicorn_Wing_R"
    pivot = (side_sign * 0.20, 1.00, 0.12)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    # Curved leading-edge wing arm (sweeps outward ±X, gently up +Y, and back -Z)
    arm_ctrl = [
        (0.00, 0.00, 0.02),
        (side_sign * 0.14, 0.14, -0.04),
        (side_sign * 0.28, 0.24, -0.18),
        (side_sign * 0.36, 0.20, -0.34),
    ]
    build_ribbon_lock(
        bm, arm_ctrl,
        widths=lambda t: 0.056 * (1.0 - t * 0.55),
        thicknesses=lambda t: 0.036 * (1.0 - t * 0.55),
        n_len=7, n_prof=6, mat_index=0, uv_layer=uv
    )

    def add_swept_feather(root, tip, mid_drop, max_width, thickness=0.013):
        """Build a smooth broad curved feather blade directly from root to tip."""
        rv = Vector(root)
        tv = Vector(tip)
        mid = rv.lerp(tv, 0.5) + Vector((side_sign * 0.03, mid_drop, 0.0))
        ctrl = [rv, mid, tv]
        pts_b = [t2b(*p) for p in ctrl]
        sampled = build_catmull_curve_points(pts_b, 5)
        n_p = 6
        rings = []
        for i, p in enumerate(sampled):
            t = i / 5.0
            tan = (sampled[1] - sampled[0]) if i == 0 else (sampled[-1] - sampled[-2]) if i == 5 else (sampled[i + 1] - sampled[i - 1])
            right, up, _ = frame_from_tangent(tan, Vector((0, 0, 1)))
            w = max(0.006, max_width * (math.sin(max(0.10, t) * math.pi * 0.88) * 0.85 + 0.18 * (1.0 - t)))
            th = max(0.003, thickness * (1.0 - t * 0.55))
            ring = []
            for j in range(n_p):
                ang = (j / n_p) * 2.0 * math.pi
                ring.append(p + right * (math.cos(ang) * w) + up * (math.sin(ang) * th))
            rings.append(ring)
        loft_rings(bm, rings, close_start=True, close_end=True, mat_index=0, uv_layer=uv)

    # 7 broad overlapping primary feathers fanning gracefully backward & downward
    for i in range(7):
        u = i / 6.0
        root = (
            side_sign * (0.06 + u * 0.25),
            0.06 + math.sin(u * math.pi * 0.85) * 0.16,
            -0.02 - u * 0.26,
        )
        tip = (
            side_sign * (0.14 + u * 0.30),
            -0.08 + (1.0 - u) * 0.04 + math.sin(u * math.pi) * 0.05,
            -0.44 - (1.0 - abs(u - 0.38)) * 0.32 - u * 0.14,
        )
        add_swept_feather(root, tip, mid_drop=0.05, max_width=0.072 - u * 0.012, thickness=0.013)

    # 5 plush overlapping secondary covert feathers cushioning the wing root
    for i in range(5):
        u = i / 4.0
        root = (
            side_sign * (0.05 + u * 0.20),
            0.07 + math.sin(u * math.pi * 0.8) * 0.12,
            0.01 - u * 0.19,
        )
        tip = (
            side_sign * (0.12 + u * 0.23),
            0.00 + (1.0 - u) * 0.03,
            -0.25 - (1.0 - u * 0.4) * 0.20,
        )
        add_swept_feather(root, tip, mid_drop=0.03, max_width=0.068 - u * 0.008, thickness=0.015)

    return finalize_mesh_obj(name, bm, pivot, [wing_mat], col, smooth=True, auto_uv=False)


def build_saddle(col, saddle_mat, trim_mat):
    pivot = (0.0, BODY_BASE_Y, 0.0)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    # Contoured saddle pad hugging the torso top from z=-0.20 to +0.20
    nz = 8
    na = 12
    thick = 0.022
    outer_grid = []
    inner_grid = []
    for iz in range(nz + 1):
        u = iz / nz
        z_t = -0.21 + 0.42 * u
        o_row = []
        i_row = []
        for ia in range(na + 1):
            v = ia / na
            ang = -1.18 + 2.36 * v
            r_in_x = 0.242
            r_in_y = 0.212
            y_base = 0.024 + (0.014 if abs(z_t) > 0.12 else 0.0)
            x_in = math.sin(ang) * r_in_x
            y_in = y_base + math.cos(ang) * r_in_y
            x_out = math.sin(ang) * (r_in_x + thick)
            y_out = y_base + math.cos(ang) * (r_in_y + thick)
            o_row.append(bm.verts.new(t2b(x_out, y_out, z_t)))
            i_row.append(bm.verts.new(t2b(x_in, y_in, z_t)))
        outer_grid.append(o_row)
        inner_grid.append(i_row)

    for iz in range(nz):
        for ia in range(na):
            f_o = bm.faces.new((outer_grid[iz][ia], outer_grid[iz + 1][ia], outer_grid[iz + 1][ia + 1], outer_grid[iz][ia + 1]))
            f_o.material_index = 0
            f_o.smooth = True
            f_i = bm.faces.new((inner_grid[iz][ia + 1], inner_grid[iz + 1][ia + 1], inner_grid[iz + 1][ia], inner_grid[iz][ia]))
            f_i.material_index = 0
            f_i.smooth = True

    # Gold trim borders front & back
    for z_t in (-0.21, 0.21):
        ctrl = []
        for ia in range(11):
            v = ia / 10.0
            ang = -1.18 + 2.36 * v
            ctrl.append((math.sin(ang) * 0.270, 0.032 + math.cos(ang) * 0.240, z_t))
        build_ribbon_lock(bm, ctrl, widths=lambda t: 0.018, thicknesses=lambda t: 0.016, n_len=10, n_prof=6, mat_index=1, uv_layer=uv)

    return finalize_mesh_obj("Unicorn_Saddle", bm, pivot, [saddle_mat, trim_mat], col, smooth=True, auto_uv=False)


def build_scarf(col, scarf_mat, stripe_mat):
    """Draped knit scarf at pivot (0, 0.94, 0.34) with tails routed strictly outside the front chest (+Z)."""
    pivot = (0.0, 0.94, 0.34)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    # Wrapped knit collar loop snug around lower neck
    n_maj = 18
    n_min = 9
    eul = Euler((-0.34, 0.0, 0.0), "XYZ").to_matrix()
    rings = []
    for i in range(n_maj):
        ang = (i / n_maj) * 2.0 * math.pi
        c_pt = Vector((math.cos(ang) * 0.194, 0.0, math.sin(ang) * 0.214))
        rad_dir = c_pt.normalized()
        ring = []
        for j in range(n_min):
            phi = (j / n_min) * 2.0 * math.pi
            p = c_pt + rad_dir * (math.cos(phi) * 0.044) + Vector((0.0, math.sin(phi) * 0.052, 0.0))
            p = eul @ p + Vector((0.0, 0.135, 0.095))
            ring.append(t2b(p.x, p.y, p.z))
        rings.append(ring)
    vr = [[bm.verts.new(p) for p in r] for r in rings]
    for i in range(n_maj):
        inext = (i + 1) % n_maj
        for j in range(n_min):
            jn = (j + 1) % n_min
            f = bm.faces.new((vr[i][j], vr[i][jn], vr[inext][jn], vr[inext][j]))
            f.material_index = 0
            f.smooth = True

    # Shortened knit tails routed strictly forward along the outer chest (+Z > 0.23, well clear of torso!)
    tail1 = [(0.11, 0.11, 0.23), (0.125, 0.01, 0.275), (0.115, -0.09, 0.275)]
    build_ribbon_lock(bm, tail1, widths=lambda t: 0.040, thicknesses=lambda t: 0.014, n_len=6, n_prof=6, mat_index=0, uv_layer=uv)
    tail2 = [(0.065, 0.10, 0.24), (0.045, 0.02, 0.285), (0.028, -0.06, 0.285)]
    build_ribbon_lock(bm, tail2, widths=lambda t: 0.034, thicknesses=lambda t: 0.012, n_len=5, n_prof=6, mat_index=1, uv_layer=uv)

    return finalize_mesh_obj("Unicorn_Scarf", bm, pivot, [scarf_mat, stripe_mat], col, smooth=True, auto_uv=False)


# ---------------------------------------------------------------------------
# Preview-only Eyes (NOT exported in GLB; live Three.js uses clearcoat eyes)
# ---------------------------------------------------------------------------
def build_preview_eyes(col, iris_mat):
    objs = []
    for side in (-1.0, 1.0):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.034)
        obj = finalize_mesh_obj(
            f"_Preview_Eye_{'L' if side < 0 else 'R'}",
            bm, (side * 0.118, 1.54, 0.725), [iris_mat], col, smooth=True
        )
        objs.append(obj)
    return objs


# ---------------------------------------------------------------------------
# Studio Lighting & Cameras (EXCLUDED from GLB export)
# ---------------------------------------------------------------------------
def setup_studio(col):
    # Soft studio floor for contact shadows
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, radius=3.0, segments=48)
    floor_mat = make_material("_StudioFloor", base_color=(0.82, 0.87, 0.93, 1.0), roughness=0.82)
    floor = finalize_mesh_obj("_Preview_Floor", bm, (0.0, -0.002, 0.0), [floor_mat], col, smooth=True)

    # 3-point studio lights
    def add_area(name, loc_t, target_t, energy, color, size):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = t2b(*loc_t)
        direction = t2b(*target_t) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        link_to_collection(lobj, col)
        return lobj

    add_area("KeyLight", (2.6, 3.0, 2.8), (0.0, 1.0, 0.1), 220.0, (1.0, 0.95, 0.88), 2.2)
    add_area("FillLight", (-2.8, 1.8, 2.0), (0.0, 0.9, 0.0), 85.0, (0.78, 0.88, 1.0), 2.8)
    add_area("RimLight", (-1.4, 2.4, -2.6), (0.0, 1.1, 0.0), 150.0, (0.90, 0.95, 1.0), 1.8)

    def add_camera(name, loc_t, target_t, lens=45.0):
        cdata = bpy.data.cameras.new(name=name)
        cdata.lens = lens
        cobj = bpy.data.objects.new(name, cdata)
        cobj.location = t2b(*loc_t)
        direction = t2b(*target_t) - cobj.location
        cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        link_to_collection(cobj, col)
        return cobj

    cam_34 = add_camera("Cam_Front34", (2.35, 1.42, 2.55), (0.0, 0.95, 0.08), lens=44.0)
    cam_side = add_camera("Cam_Side", (3.25, 1.02, 0.08), (0.0, 0.92, 0.08), lens=46.0)
    bpy.context.scene.camera = cam_34
    return floor, cam_34, cam_side


def main():
    clear_scene()

    col_geo = ensure_collection("Unicorn")
    col_studio = ensure_collection("Studio")

    # Materials
    coat_mat = make_material("Coat", (0.96, 0.97, 0.99, 1.0), roughness=0.48, sheen_weight=0.55, coat_weight=0.14)
    snout_mat = make_material("Snout", (0.96, 0.85, 0.89, 1.0), roughness=0.68, sheen_weight=0.75)
    nostril_mat = make_material("Nostril", (0.36, 0.19, 0.27, 1.0), roughness=0.62)
    inner_ear_mat = make_material("InnerEar", (0.95, 0.66, 0.78, 1.0), roughness=0.78)
    hoof_mat = make_material("Hoof", (0.98, 0.74, 0.14, 1.0), roughness=0.22, metallic=0.68, coat_weight=0.8)
    tattoo_mat = make_material("Tattoo", (1.0, 1.0, 1.0, 0.0), roughness=0.35, alpha=0.0)
    horn_mat = make_material("Horn", (0.99, 0.82, 0.24, 1.0), roughness=0.12, metallic=0.30, coat_weight=1.0,
                             emission=(0.99, 0.84, 0.30, 1.0), emission_strength=0.18)
    mane_colors = [
        (0.86, 0.15, 0.47, 1.0),
        (0.93, 0.28, 0.60, 1.0),
        (0.96, 0.45, 0.71, 1.0),
        (0.98, 0.66, 0.83, 1.0),
    ]
    mane_mats = [
        make_material(f"Mane_{i}", c, roughness=0.34, sheen_weight=0.75, coat_weight=0.22)
        for i, c in enumerate(mane_colors)
    ]
    wing_mat = make_material("Wing", (0.97, 0.98, 1.0, 1.0), roughness=0.28, metallic=0.10,
                             emission=(0.73, 0.90, 0.99, 1.0), emission_strength=0.12)
    saddle_mat = make_material("Saddle", (0.58, 0.20, 0.92, 1.0), roughness=0.60, sheen_weight=0.65)
    trim_mat = make_material("SaddleTrim", (0.99, 0.88, 0.28, 1.0), roughness=0.24, metallic=0.72)
    scarf_mat = make_material("Scarf", (0.88, 0.11, 0.28, 1.0), roughness=0.86)
    stripe_mat = make_material("ScarfStripe", (0.99, 0.95, 0.78, 1.0), roughness=0.88)
    eye_mat = make_material("_PreviewEye", (0.24, 0.22, 0.56, 1.0), roughness=0.08, coat_weight=1.0)

    export_objs = []
    torso, tat_l, tat_r = build_torso(col_geo, coat_mat, tattoo_mat)
    neck = build_neck(col_geo, coat_mat)
    head = build_head(col_geo, coat_mat, snout_mat, nostril_mat)
    ear_l = build_ear(-1.0, col_geo, coat_mat, inner_ear_mat)
    ear_r = build_ear(1.0, col_geo, coat_mat, inner_ear_mat)

    fl_u, fl_l = build_leg("FL", -0.142, 0.30, False, col_geo, coat_mat, hoof_mat)
    fr_u, fr_l = build_leg("FR", 0.142, 0.30, False, col_geo, coat_mat, hoof_mat)
    bl_u, bl_l = build_leg("BL", -0.152, -0.32, True, col_geo, coat_mat, hoof_mat)
    br_u, br_l = build_leg("BR", 0.152, -0.32, True, col_geo, coat_mat, hoof_mat)

    mane_objs, forelock_objs, tail_objs = build_mane_forelock_tail(col_geo, mane_mats)
    horn = build_horn(col_geo, horn_mat)
    wing_l = build_wing(-1.0, col_geo, wing_mat)
    wing_r = build_wing(1.0, col_geo, wing_mat)
    saddle = build_saddle(col_geo, saddle_mat, trim_mat)
    scarf = build_scarf(col_geo, scarf_mat, stripe_mat)

    export_objs.extend([
        torso, tat_l, tat_r, neck, head, ear_l, ear_r,
        fl_u, fl_l, fr_u, fr_l, bl_u, bl_l, br_u, br_l,
        *mane_objs, *forelock_objs, *tail_objs,
        horn, wing_l, wing_r, saddle, scarf,
    ])

    build_preview_eyes(col_studio, eye_mat)
    setup_studio(col_studio)

    # Export GLB with Unicorn_Horn straight along local +Y (Three.js hornContainer applies rotX=0.62)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = torso

    # Triangle count summary
    total_tris = 0
    for obj in export_objs:
        obj.data.calc_loop_triangles()
        total_tris += len(obj.data.loop_triangles)
    print(f"[build_unicorn] Total exported triangles: {total_tris} across {len(export_objs)} objects")

    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_vertex_color="ACTIVE",
        use_selection=True,
    )
    print(f"[build_unicorn] Exported GLB -> {GLB_PATH} ({os.path.getsize(GLB_PATH) / 1024:.1f} KB)")

    # Tilt horn forward for Blender preview renders (not baked into GLB!)
    horn.rotation_euler = (0.62, 0.0, 0.0)
    # Hide tattoo shells & alternate accessories slightly so Blender preview looks crisp
    tat_l.hide_render = True
    tat_r.hide_render = True
    tat_l.hide_viewport = True
    tat_r.hide_viewport = True
    saddle.hide_render = True
    saddle.hide_viewport = True

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print(f"[build_unicorn] Saved .blend -> {BLEND_PATH}")


if __name__ == "__main__":
    main()
