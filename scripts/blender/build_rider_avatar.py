"""
Standalone Blender 5.3 script to build a semi-realistic 8-year-old explorer rider avatar.
Saves:   /Users/nshah/.gemini/antigravity/scratch/bc-winter-quest/assets/blender/rider_avatar.blend
Exports: /Users/nshah/.gemini/antigravity/scratch/bc-winter-quest/public/models/rider_avatar.glb

Coordinate mapping: Three.js (x, y, z) [+Y up, +Z forward] -> Blender (x, -z, y) [+Z up, -Y forward].
NEVER calls bpy.ops.wm.read_factory_settings() so the Blender MCP add-on stays alive.
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = "/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest"
BLEND_PATH = os.path.join(REPO_ROOT, "assets", "blender", "rider_avatar.blend")
GLB_PATH = os.path.join(REPO_ROOT, "public", "models", "rider_avatar.glb")

os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)


# ---------------------------------------------------------------------------
# Coordinate & Scene Helpers
# ---------------------------------------------------------------------------

def t2b(x, y, z):
    """Three.js (x, y, z) -> Blender (x, -z, y)."""
    return (float(x), float(-z), float(y))


def v_t2b(v):
    return Vector(t2b(v[0], v[1], v[2]))


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col, do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)


def set_principled_input(bsdf, names, value):
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def make_material(name, rgba, roughness=0.6, metallic=0.0, coat=0.0, sheen=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if coat > 0.0:
        set_principled_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
        set_principled_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.12)
    if sheen > 0.0:
        set_principled_input(bsdf, ["Sheen Weight", "Sheen"], sheen)
        set_principled_input(bsdf, ["Sheen Roughness"], 0.6)
    if emission is not None and emission_strength > 0.0:
        set_principled_input(bsdf, ["Emission Color", "Emission"], (emission[0], emission[1], emission[2], 1.0))
        set_principled_input(bsdf, ["Emission Strength"], emission_strength)
    if alpha < 1.0:
        set_principled_input(bsdf, ["Alpha"], alpha)
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    return mat


def get_or_create_materials():
    return {
        "Skin": make_material("Skin", (0.859, 0.631, 0.455), roughness=0.54, sheen=0.32),
        "Lips": make_material("Lips", (0.725, 0.345, 0.431), roughness=0.38, coat=0.25),
        "Blush": make_material("Blush", (0.865, 0.560, 0.520), roughness=0.78),
        "Eyebrow": make_material("Eyebrow", (0.145, 0.118, 0.135), roughness=0.55),
        "Coat": make_material("Coat", (0.051, 0.580, 0.533), roughness=0.60, sheen=0.40),
        "CoatAccent": make_material("CoatAccent", (0.078, 0.722, 0.651), roughness=0.52, sheen=0.35),
        "Fur": make_material("Fur", (0.960, 0.970, 0.985), roughness=0.92, sheen=0.85),
        "Brass": make_material("Brass", (0.957, 0.788, 0.365), roughness=0.22, metallic=0.88),
        "Pants": make_material("Pants", (0.118, 0.161, 0.231), roughness=0.82),
        "Boot": make_material("Boot", (0.361, 0.212, 0.133), roughness=0.38, coat=0.28),
        "BootSole": make_material("BootSole", (0.122, 0.110, 0.141), roughness=0.92),
        "Lace": make_material("Lace", (0.906, 0.847, 0.757), roughness=0.82),
        "SummerFabric": make_material("SummerFabric", (0.961, 0.620, 0.043), roughness=0.70, sheen=0.26),
        "SummerTrim": make_material("SummerTrim", (0.996, 0.941, 0.541), roughness=0.48),
        "SummerShorts": make_material("SummerShorts", (0.145, 0.388, 0.922), roughness=0.80),
        "SkinLeg": make_material("Skin", (0.859, 0.631, 0.455), roughness=0.54, sheen=0.32),
        "Sock": make_material("Sock", (0.980, 0.985, 0.995), roughness=0.86),
        "Sneaker": make_material("Sneaker", (0.965, 0.976, 0.988), roughness=0.42),
        "SneakerTrim": make_material("SneakerTrim", (0.961, 0.620, 0.043), roughness=0.44),
        "HairRoot": make_material("HairRoot", (0.165, 0.125, 0.160), roughness=0.36, sheen=0.60, coat=0.20),
        "HairTip_0": make_material("HairTip_0", (0.165, 0.125, 0.160), roughness=0.36, sheen=0.60, coat=0.20),
        "HairTip_1": make_material("HairTip_1", (0.165, 0.125, 0.160), roughness=0.36, sheen=0.60, coat=0.20),
        "HairTip_2": make_material("HairTip_2", (0.165, 0.125, 0.160), roughness=0.36, sheen=0.60, coat=0.20),
        "HairTiePink": make_material("HairTiePink", (0.957, 0.447, 0.714), roughness=0.45),
        "HairTieBlue": make_material("HairTieBlue", (0.220, 0.741, 0.973), roughness=0.45),
        "BeanieRed": make_material("BeanieRed", (0.882, 0.114, 0.282), roughness=0.86, sheen=0.65),
        "CrownGold": make_material("CrownGold", (0.984, 0.749, 0.141), roughness=0.18, metallic=0.88, emission=(0.57, 0.25, 0.05), emission_strength=0.15),
        "GemPink": make_material("GemPink", (0.957, 0.447, 0.714), roughness=0.08, coat=1.0, emission=(0.93, 0.28, 0.60), emission_strength=0.45),
        "GemCyan": make_material("GemCyan", (0.220, 0.741, 0.973), roughness=0.08, coat=1.0, emission=(0.05, 0.65, 0.91), emission_strength=0.45),
        "VineGreen": make_material("VineGreen", (0.086, 0.639, 0.290), roughness=0.72),
        "FlowerPink": make_material("FlowerPink", (0.984, 0.443, 0.522), roughness=0.50),
        "FlowerYellow": make_material("FlowerYellow", (0.992, 0.878, 0.278), roughness=0.48),
        "FlowerWhite": make_material("FlowerWhite", (1.0, 0.969, 0.929), roughness=0.52),
        "FlowerLilac": make_material("FlowerLilac", (0.655, 0.545, 0.980), roughness=0.50),
        "CapeCyan": make_material("CapeCyan", (0.404, 0.910, 0.976), roughness=0.18, metallic=0.12, coat=0.75, emission=(0.03, 0.57, 0.70), emission_strength=0.18, alpha=0.84),
        "WingLilac": make_material("WingLilac", (0.941, 0.671, 0.988), roughness=0.14, metallic=0.10, coat=0.85, emission=(0.85, 0.27, 0.94), emission_strength=0.22, alpha=0.78),
        "Straw": make_material("Straw", (0.957, 0.812, 0.420), roughness=0.82),
        "RibbonRose": make_material("RibbonRose", (0.957, 0.247, 0.369), roughness=0.52),
        "FrameDark": make_material("FrameDark", (0.059, 0.090, 0.165), roughness=0.24, metallic=0.28),
        "LensBlue": make_material("LensBlue", (0.008, 0.518, 0.780), roughness=0.06, metallic=0.35, coat=1.0, alpha=0.88),
        "VisorPink": make_material("VisorPink", (0.925, 0.282, 0.600), roughness=0.56),
        "VisorGold": make_material("VisorGold", (0.984, 0.749, 0.141), roughness=0.46),
        # Preview-only eyes (not part of Avatar_Head export, only for Blender studio render!)
        "PreviewEyeWhite": make_material("PreviewEyeWhite", (0.99, 0.99, 0.99), roughness=0.12, coat=0.8),
        "PreviewEyeIris": make_material("PreviewEyeIris", (0.36, 0.21, 0.11), roughness=0.12, coat=1.0),
        "PreviewEyePupil": make_material("PreviewEyePupil", (0.03, 0.02, 0.04), roughness=0.08, coat=1.0),
    }


# ---------------------------------------------------------------------------
# BMesh Geometry Builders (all authored in Three.js local coords, converted via t2b)
# ---------------------------------------------------------------------------

class MeshBuilder:
    def __init__(self, name, pivot_t, collection):
        self.name = name
        self.pivot_t = pivot_t
        self.collection = collection
        self.bm = bmesh.new()
        self.uv_layer = self.bm.loops.layers.uv.new("UVMap")
        self.materials = []
        self._mat_index = {}

    def mat_idx(self, mat):
        if mat.name in self._mat_index:
            return self._mat_index[mat.name]
        idx = len(self.materials)
        self.materials.append(mat)
        self._mat_index[mat.name] = idx
        return idx

    def _add_face(self, verts, uvs, mat_i):
        try:
            f = self.bm.faces.new(verts)
        except ValueError:
            return None
        f.material_index = mat_i
        f.smooth = True
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv_layer].uv = uv
        return f

    def add_tube(self, points_t, radii_t, radial_segs=8, mat=None, cap_start=True, cap_end=True, uv_scale=(1.0, 1.0)):
        """Sweep an elliptical/circular profile along a 3D polyline in Three.js local coords."""
        mi = self.mat_idx(mat)
        n_pts = len(points_t)
        if n_pts < 2:
            return
        pts = [Vector(p) for p in points_t]
        rings = []
        tangents = []
        for i in range(n_pts):
            if i == 0:
                t = pts[1] - pts[0]
            elif i == n_pts - 1:
                t = pts[-1] - pts[-2]
            else:
                t = pts[i + 1] - pts[i - 1]
            if t.length < 1e-6:
                t = tangents[-1] if tangents else Vector((0, 1, 0))
            else:
                t = t.normalized()
            tangents.append(t)

        # True parallel-transport (Bishop) frame — zero 90-degree flips or twisting!
        t0 = tangents[0]
        ref = Vector((0, 0, 1)) if abs(t0.z) < 0.85 else Vector((1, 0, 0))
        normal = t0.cross(ref).normalized()
        binorm = t0.cross(normal).normalized()

        for i in range(n_pts):
            t = tangents[i]
            if i > 0:
                q = tangents[i - 1].rotation_difference(t)
                normal = q @ normal
                normal = normal - t * normal.dot(t)
                if normal.length < 1e-6:
                    ref_fb = Vector((0, 0, 1)) if abs(t.z) < 0.85 else Vector((1, 0, 0))
                    normal = t.cross(ref_fb).normalized()
                else:
                    normal.normalize()
                binorm = t.cross(normal).normalized()

            r_val = radii_t[i]
            if isinstance(r_val, (tuple, list)):
                rx, rz = max(0.0008, r_val[0]), max(0.0008, r_val[1])
            else:
                rx = rz = max(0.0008, r_val)

            ring = []
            for j in range(radial_segs):
                a = (j / radial_segs) * math.tau
                p_t = pts[i] + normal * (math.cos(a) * rx) + binorm * (math.sin(a) * rz)
                ring.append(self.bm.verts.new(t2b(p_t.x, p_t.y, p_t.z)))
            rings.append(ring)

        for i in range(n_pts - 1):
            v0 = (i / (n_pts - 1)) * uv_scale[1]
            v1 = ((i + 1) / (n_pts - 1)) * uv_scale[1]
            rA, rB = rings[i], rings[i + 1]
            for j in range(radial_segs):
                jn = (j + 1) % radial_segs
                u0 = (j / radial_segs) * uv_scale[0]
                u1 = ((j + 1) / radial_segs) * uv_scale[0]
                # Flip winding if needed; recalculate_normals fixes consistency cleanly
                self._add_face(
                    (rA[j], rA[jn], rB[jn], rB[j]),
                    ((u0, v0), (u1, v0), (u1, v1), (u0, v1)),
                    mi,
                )

        if cap_start and len(rings[0]) >= 3:
            c = self.bm.verts.new(t2b(pts[0].x, pts[0].y, pts[0].z))
            for j in range(radial_segs):
                jn = (j + 1) % radial_segs
                self._add_face((c, rings[0][jn], rings[0][j]), ((0.5, 0.5), (1.0, 0.5), (0.5, 1.0)), mi)
        if cap_end and len(rings[-1]) >= 3:
            c = self.bm.verts.new(t2b(pts[-1].x, pts[-1].y, pts[-1].z))
            for j in range(radial_segs):
                jn = (j + 1) % radial_segs
                self._add_face((c, rings[-1][j], rings[-1][jn]), ((0.5, 0.5), (0.5, 1.0), (1.0, 0.5)), mi)

    def add_lathe(self, profile_ry, segs=20, mat=None, scale=(1.0, 1.0, 1.0), offset=(0.0, 0.0, 0.0), deform_fn=None, cap_bottom=True, cap_top=True):
        """Revolve (radius, y) profile around local Y axis in Three.js coords."""
        mi = self.mat_idx(mat)
        n = len(profile_ry)
        rings = []
        ox, oy, oz = offset
        sx, sy, sz = scale
        for i, (r, y) in enumerate(profile_ry):
            ring = []
            for j in range(segs):
                a = (j / segs) * math.tau
                x = math.cos(a) * r * sx
                z = math.sin(a) * r * sz
                yy = y * sy
                if deform_fn is not None:
                    x, yy, z = deform_fn(x, yy, z, a, i / max(1, n - 1))
                ring.append(self.bm.verts.new(t2b(x + ox, yy + oy, z + oz)))
            rings.append(ring)

        for i in range(n - 1):
            v0 = i / (n - 1)
            v1 = (i + 1) / (n - 1)
            for j in range(segs):
                jn = (j + 1) % segs
                u0 = j / segs
                u1 = (j + 1) / segs
                self._add_face(
                    (rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]),
                    ((u0, v0), (u1, v0), (u1, v1), (u0, v1)),
                    mi,
                )

        if cap_bottom and profile_ry[0][0] > 1e-4:
            cb = self.bm.verts.new(t2b(ox, profile_ry[0][1] * sy + oy, oz))
            for j in range(segs):
                jn = (j + 1) % segs
                self._add_face((cb, rings[0][jn], rings[0][j]), ((0.5, 0.5), (1.0, 0.0), (0.0, 0.0)), mi)
        if cap_top and profile_ry[-1][0] > 1e-4:
            ct = self.bm.verts.new(t2b(ox, profile_ry[-1][1] * sy + oy, oz))
            for j in range(segs):
                jn = (j + 1) % segs
                self._add_face((ct, rings[-1][j], rings[-1][jn]), ((0.5, 0.5), (0.0, 1.0), (1.0, 1.0)), mi)

    def add_sphere(self, center, radii, u_segs=14, v_segs=10, mat=None, rot_euler=(0.0, 0.0, 0.0), phi_range=(0.0, math.tau), theta_range=(0.0, math.pi), deform_fn=None):
        """Add UV sphere / dome / ellipsoid in Three.js local coords."""
        mi = self.mat_idx(mat)
        cx, cy, cz = center
        rx, ry, rz = radii if isinstance(radii, (tuple, list)) else (radii, radii, radii)
        rot_m = Euler((rot_euler[0], rot_euler[1], rot_euler[2]), 'XYZ').to_matrix()
        p0, p1 = phi_range
        t0, t1 = theta_range
        closed_phi = abs((p1 - p0) - math.tau) < 1e-3

        grid = []
        for iv in range(v_segs + 1):
            vt = iv / v_segs
            theta = t0 + (t1 - t0) * vt
            sin_t = math.sin(theta)
            cos_t = math.cos(theta)
            row = []
            for iu in range(u_segs if closed_phi else u_segs + 1):
                ut = iu / u_segs
                phi = p0 + (p1 - p0) * ut
                x = math.cos(phi) * sin_t * rx
                y = cos_t * ry
                z = math.sin(phi) * sin_t * rz
                if deform_fn is not None:
                    x, y, z = deform_fn(x, y, z, phi, theta)
                p = rot_m @ Vector((x, y, z)) + Vector((cx, cy, cz))
                row.append(self.bm.verts.new(t2b(p.x, p.y, p.z)))
            grid.append(row)

        u_count = u_segs if closed_phi else u_segs
        for iv in range(v_segs):
            v0, v1 = iv / v_segs, (iv + 1) / v_segs
            for iu in range(u_count):
                iun = (iu + 1) % u_segs if closed_phi else (iu + 1)
                u0, u1 = iu / u_segs, (iu + 1) / u_segs
                a, b, c, d = grid[iv][iu], grid[iv][iun], grid[iv + 1][iun], grid[iv + 1][iu]
                if (a.co - b.co).length < 1e-6 and (c.co - d.co).length < 1e-6:
                    continue
                if (a.co - b.co).length < 1e-6:
                    self._add_face((a, c, d), ((u0, v0), (u1, v1), (u0, v1)), mi)
                elif (c.co - d.co).length < 1e-6:
                    self._add_face((a, b, c), ((u0, v0), (u1, v0), (u0, v1)), mi)
                else:
                    self._add_face((a, b, c, d), ((u0, v0), (u1, v0), (u1, v1), (u0, v1)), mi)

    def add_torus(self, center, major_r, minor_r, maj_segs=20, min_segs=8, mat=None, rot_euler=(0.0, 0.0, 0.0), scale=(1.0, 1.0, 1.0)):
        mi = self.mat_idx(mat)
        rot_m = Euler(rot_euler, 'XYZ').to_matrix()
        cx, cy, cz = center
        sx, sy, sz = scale
        rings = []
        for i in range(maj_segs):
            a = (i / maj_segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            ring = []
            for j in range(min_segs):
                b = (j / min_segs) * math.tau
                cb, sb = math.cos(b), math.sin(b)
                rr = major_r + minor_r * cb
                px = ca * rr * sx
                py = minor_r * sb * sy
                pz = sa * rr * sz
                p = rot_m @ Vector((px, py, pz)) + Vector((cx, cy, cz))
                ring.append(self.bm.verts.new(t2b(p.x, p.y, p.z)))
            rings.append(ring)

        for i in range(maj_segs):
            inext = (i + 1) % maj_segs
            u0, u1 = i / maj_segs, (i + 1) / maj_segs
            for j in range(min_segs):
                jnext = (j + 1) % min_segs
                v0, v1 = j / min_segs, (j + 1) / min_segs
                self._add_face(
                    (rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]),
                    ((u0, v0), (u1, v0), (u1, v1), (u0, v1)),
                    mi,
                )

    def add_box(self, center, size, mat=None, rot_euler=(0.0, 0.0, 0.0)):
        mi = self.mat_idx(mat)
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        rot_m = Euler(rot_euler, 'XYZ').to_matrix()
        c = Vector(center)
        corners_local = [
            (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
            (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz),
        ]
        verts = []
        for cl in corners_local:
            p = rot_m @ Vector(cl) + c
            verts.append(self.bm.verts.new(t2b(p.x, p.y, p.z)))
        quads = [
            (0, 3, 2, 1), (4, 5, 6, 7),
            (0, 1, 5, 4), (2, 3, 7, 6),
            (0, 4, 7, 3), (1, 2, 6, 5),
        ]
        for q in quads:
            self._add_face(
                (verts[q[0]], verts[q[1]], verts[q[2]], verts[q[3]]),
                ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)),
                mi,
            )

    def add_capsule(self, p0, p1, r0, r1, radial_segs=10, mat=None):
        """Capsule/tapered cylinder segment from p0 to p1 with rounded ends."""
        a = Vector(p0)
        b = Vector(p1)
        d = b - a
        L = d.length
        if L < 1e-5:
            return
        pts = [
            a - d.normalized() * (r0 * 0.55),
            a,
            a.lerp(b, 0.5),
            b,
            b + d.normalized() * (r1 * 0.55),
        ]
        radii = [r0 * 0.35, r0, 0.5 * (r0 + r1), r1, r1 * 0.35]
        self.add_tube(pts, radii, radial_segs=radial_segs, mat=mat, cap_start=True, cap_end=True)

    def add_cone(self, base_center, radius, height, segs=8, mat=None, rot_euler=(0.0, 0.0, 0.0)):
        mi = self.mat_idx(mat)
        rot_m = Euler(rot_euler, 'XYZ').to_matrix()
        c = Vector(base_center)
        ring = []
        for j in range(segs):
            a = (j / segs) * math.tau
            p = rot_m @ Vector((math.cos(a) * radius, 0.0, math.sin(a) * radius)) + c
            ring.append(self.bm.verts.new(t2b(p.x, p.y, p.z)))
        tip_p = rot_m @ Vector((0.0, height, 0.0)) + c
        tip = self.bm.verts.new(t2b(tip_p.x, tip_p.y, tip_p.z))
        bc = self.bm.verts.new(t2b(c.x, c.y, c.z))
        for j in range(segs):
            jn = (j + 1) % segs
            self._add_face((ring[j], ring[jn], tip), ((j / segs, 0.0), ((j + 1) / segs, 0.0), (0.5, 1.0)), mi)
            self._add_face((bc, ring[jn], ring[j]), ((0.5, 0.5), (1.0, 0.0), (0.0, 0.0)), mi)

    def finalize(self):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for mat in self.materials:
            mesh.materials.append(mat)
        for poly in mesh.polygons:
            poly.use_smooth = True
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = t2b(*self.pivot_t)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        self.collection.objects.link(obj)
        return obj


def catmull_rom_sample(control_pts, samples_per_seg=6):
    pts = [Vector(p) for p in control_pts]
    if len(pts) < 2:
        return pts
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[max(0, i - 1)]
        p1 = pts[i]
        p2 = pts[i + 1]
        p3 = pts[min(n - 1, i + 2)]
        steps = samples_per_seg
        for s in range(steps):
            t = s / steps
            t2 = t * t
            t3 = t2 * t
            p = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(p)
    out.append(pts[-1])
    return out


# ---------------------------------------------------------------------------
# Part Builders
# ---------------------------------------------------------------------------

def build_head(mats, col):
    """Sculpted semi-realistic 8-year-old child head at pivot (0, 1.05, 0)."""
    mb = MeshBuilder("Avatar_Head", (0.0, 1.05, 0.0), col)

    # Neck seated cleanly inside collar down to y=-0.075
    neck_prof = [
        (0.072, -0.078),
        (0.064, -0.035),
        (0.056, 0.015),
        (0.055, 0.058),
    ]
    mb.add_lathe(neck_prof, segs=16, mat=mats["Skin"], cap_bottom=True, cap_top=True)

    # Sculpted semi-realistic child cranium, cheekbones, jaw/chin, subtle eye sockets & integrated nose
    def head_deform(x, y, z, phi, theta):
        R = 0.205
        xn = x / R
        yn = y / R
        zn = z / R

        # Slightly fuller cranium at back-top for natural child proportions
        if yn > 0.15 and zn < 0.0:
            z -= yn * 0.014
            y += yn * 0.008

        # Soft cheek fullness
        if -0.45 < yn < 0.02 and zn > 0.25:
            cheek = math.exp(-((abs(xn) - 0.52) / 0.28) ** 2 - ((yn + 0.16) / 0.26) ** 2)
            z += cheek * 0.014
            x *= 1.0 + cheek * 0.05

        # Gentle jaw taper & refined chin
        if yn < -0.10:
            jaw_t = min(1.0, (-0.10 - yn) / 0.90)
            x *= 1.0 - jaw_t * 0.24
            if zn > 0.08:
                z += jaw_t * 0.012
            if yn < -0.72 and zn > 0.15:
                chin_mask = math.exp(-(xn / 0.28) ** 2)
                z += chin_mask * 0.010

        # Subtle recessed eye sockets matching Three.js eyeL/R at (±0.078, 0.215, 0.188)
        if zn > 0.45:
            for side in (-1.0, 1.0):
                dx = xn - side * 0.38
                dy = yn - 0.03
                socket = math.exp(-(dx / 0.22) ** 2 - (dy / 0.18) ** 2)
                z -= socket * 0.014

            # Subtle brow ridge right above sockets
            brow = math.exp(-((abs(xn) - 0.36) / 0.26) ** 2 - ((yn - 0.30) / 0.10) ** 2)
            z += brow * 0.007

            # Sculpted child nose bridge & softly upturned tip
            bridge = math.exp(-(xn / 0.13) ** 2 - ((yn + 0.02) / 0.20) ** 2)
            tip = math.exp(-(xn / 0.14) ** 2 - ((yn + 0.20) / 0.12) ** 2)
            wing = math.exp(-((abs(xn) - 0.11) / 0.08) ** 2 - ((yn + 0.24) / 0.07) ** 2)
            z += bridge * 0.018 + tip * 0.030 + wing * 0.008
            y += tip * 0.004

        return (x, y * 1.045, z * 0.97)

    mb.add_sphere((0.0, 0.21, 0.0), (0.205, 0.205, 0.205), u_segs=22, v_segs=16, mat=mats["Skin"], deform_fn=head_deform)

    # Sculpted ears with outer helix rim & inner blush recess
    for side in (-1.0, 1.0):
        ex = side * 0.198
        ey = 0.194
        ez = -0.012
        mb.add_sphere((ex, ey, ez), (0.023, 0.044, 0.031), u_segs=8, v_segs=6, mat=mats["Skin"], rot_euler=(0.0, side * 0.22, side * 0.08))
        mb.add_sphere((ex + side * 0.009, ey - 0.002, ez + 0.008), (0.011, 0.025, 0.016), u_segs=6, v_segs=5, mat=mats["Blush"], rot_euler=(0.0, side * 0.22, side * 0.08))

    # Sculpted natural lips (upper Cupid's bow + cushioned lower lip)
    upper_lip_pts = catmull_rom_sample([
        (-0.038, 0.129, 0.188),
        (-0.016, 0.131, 0.203),
        (0.0, 0.127, 0.206),
        (0.016, 0.131, 0.203),
        (0.038, 0.129, 0.188),
    ], samples_per_seg=3)
    upper_radii = [0.0028 + 0.0028 * math.sin((i / (len(upper_lip_pts) - 1)) * math.pi) for i in range(len(upper_lip_pts))]
    mb.add_tube(upper_lip_pts, upper_radii, radial_segs=7, mat=mats["Lips"])

    lower_lip_pts = catmull_rom_sample([
        (-0.031, 0.124, 0.190),
        (0.0, 0.113, 0.206),
        (0.031, 0.124, 0.190),
    ], samples_per_seg=4)
    lower_radii = [0.0032 + 0.0040 * math.sin((i / (len(lower_lip_pts) - 1)) * math.pi) for i in range(len(lower_lip_pts))]
    mb.add_tube(lower_lip_pts, lower_radii, radial_segs=7, mat=mats["Lips"])

    # Expressive arched eyebrows (smooth parallel-transport tubes, tucked gently onto brow ridge)
    for side in (-1.0, 1.0):
        brow_pts = catmull_rom_sample([
            (side * 0.044, 0.276, 0.194),
            (side * 0.080, 0.290, 0.189),
            (side * 0.116, 0.274, 0.168),
        ], samples_per_seg=3)
        brow_r = [0.0058 * (1.0 - 0.32 * (i / (len(brow_pts) - 1))) for i in range(len(brow_pts))]
        mb.add_tube(brow_pts, brow_r, radial_segs=6, mat=mats["Eyebrow"])

    return mb.finalize()


def build_preview_eyes(mats, col):
    """Non-exported preview eyes so Blender studio renders show the face accurately."""
    mb = MeshBuilder("Preview_Eyes", (0.0, 1.05, 0.0), col)
    for side in (-1.0, 1.0):
        cx, cy, cz = side * 0.078, 0.215, 0.188
        mb.add_sphere((cx, cy, cz), (0.037, 0.039, 0.019), u_segs=14, v_segs=10, mat=mats["PreviewEyeWhite"], rot_euler=(0.0, side * 0.24, 0.0))
        mb.add_sphere((cx + side * 0.003, cy, cz + 0.011), (0.027, 0.030, 0.013), u_segs=14, v_segs=10, mat=mats["PreviewEyeIris"], rot_euler=(0.0, side * 0.24, 0.0))
        mb.add_sphere((cx + side * 0.005, cy, cz + 0.019), (0.015, 0.016, 0.008), u_segs=12, v_segs=8, mat=mats["PreviewEyePupil"], rot_euler=(0.0, side * 0.24, 0.0))
    return mb.finalize()


def build_torsos(mats, col):
    pivot = (0.0, 0.78, 0.0)
    objs = {}

    # 1. Winter Quilted Parka
    mw = MeshBuilder("Avatar_Torso_Winter", pivot, col)
    parka_prof = []
    for i in range(19):
        t = i / 18.0
        y = -0.26 + t * 0.49
        r = 0.224 - t * 0.088 + math.sin(t * math.pi * 1.1) * 0.016
        if 0.35 < t < 0.65:
            r -= math.sin((t - 0.35) * math.pi / 0.30) * 0.014
        r += abs(math.sin(t * math.pi * 5.0)) * 0.013
        if i == 0:
            r = 0.02
        if i == 18:
            r = 0.082
        parka_prof.append((r, y))
    mw.add_lathe(parka_prof, segs=24, mat=mats["Coat"], scale=(1.0, 1.0, 0.84))
    mw.add_sphere((0.0, 0.205, 0.0), (0.192, 0.092, 0.140), u_segs=18, v_segs=10, mat=mats["Coat"])
    mw.add_torus((0.0, -0.252, 0.0), 0.214, 0.026, maj_segs=24, min_segs=8, mat=mats["Fur"], scale=(1.0, 1.0, 0.84))
    mw.add_torus((0.0, 0.232, -0.01), 0.136, 0.042, maj_segs=22, min_segs=10, mat=mats["Fur"], rot_euler=(-0.10, 0.0, 0.0))
    mw.add_sphere((0.0, 0.18, -0.125), (0.156, 0.105, 0.094), u_segs=16, v_segs=10, mat=mats["Coat"])
    # Placket, brass zipper, belt, buckle & angled pockets
    mw.add_box((0.0, -0.02, 0.168), (0.032, 0.44, 0.022), mat=mats["CoatAccent"], rot_euler=(-0.10, 0.0, 0.0))
    mw.add_box((0.0, -0.02, 0.174), (0.009, 0.44, 0.024), mat=mats["Brass"], rot_euler=(-0.10, 0.0, 0.0))
    mw.add_box((0.0, 0.16, 0.162), (0.016, 0.030, 0.012), mat=mats["Brass"])
    mw.add_torus((0.0, -0.06, 0.0), 0.172, 0.018, maj_segs=22, min_segs=8, mat=mats["CoatAccent"], scale=(1.0, 1.0, 0.84))
    mw.add_box((0.0, -0.06, 0.172), (0.052, 0.040, 0.018), mat=mats["Brass"])
    for side in (-1.0, 1.0):
        mw.add_box((side * 0.105, -0.135, 0.156), (0.058, 0.014, 0.018), mat=mats["CoatAccent"], rot_euler=(0.0, side * -0.35, side * -0.22))
    objs["winter"] = mw.finalize()

    # 2. Summer Crew-Neck Tee + Shorts Waistband
    mt = MeshBuilder("Avatar_Torso_SummerTee", pivot, col)
    tee_prof = [
        (0.02, -0.17), (0.172, -0.17), (0.156, -0.06), (0.152, 0.05),
        (0.168, 0.16), (0.132, 0.215), (0.075, 0.22),
    ]
    mt.add_lathe(tee_prof, segs=22, mat=mats["SummerFabric"], scale=(1.0, 1.0, 0.84))
    mt.add_sphere((0.0, 0.20, 0.0), (0.184, 0.074, 0.134), u_segs=16, v_segs=10, mat=mats["SummerFabric"])
    mt.add_torus((0.0, 0.22, -0.005), 0.105, 0.016, maj_segs=20, min_segs=7, mat=mats["SummerTrim"], rot_euler=(-0.10, 0.0, 0.0))
    mt.add_sphere((0.0, 0.06, 0.138), (0.046, 0.046, 0.008), u_segs=12, v_segs=6, mat=mats["SummerTrim"], rot_euler=(-0.08, 0.0, 0.0))
    shorts_prof = [(0.188, -0.27), (0.182, -0.21), (0.175, -0.15)]
    mt.add_lathe(shorts_prof, segs=20, mat=mats["SummerShorts"], scale=(1.0, 1.0, 0.84))
    objs["summerTee"] = mt.finalize()

    # 3. Summer Twirly Sundress with Pleated Skirt, Sash & Bow
    md = MeshBuilder("Avatar_Torso_SummerDress", pivot, col)
    dress_prof = [
        (0.02, -0.32), (0.265, -0.32), (0.228, -0.21), (0.184, -0.11),
        (0.155, -0.04), (0.160, 0.07), (0.164, 0.17), (0.125, 0.215), (0.075, 0.22),
    ]

    def pleat_deform(x, y, z, a, t):
        if y < -0.10:
            pt = min(1.0, (-0.10 - y) / 0.22)
            ripple = 1.0 + math.sin(a * 9.0) * 0.062 * pt
            x *= ripple
            z *= ripple
            y += math.cos(a * 9.0) * 0.012 * pt
        return (x, y, z)

    md.add_lathe(dress_prof, segs=28, mat=mats["SummerFabric"], scale=(1.0, 1.0, 0.86), deform_fn=pleat_deform)
    md.add_sphere((0.0, 0.20, 0.0), (0.177, 0.070, 0.131), u_segs=16, v_segs=10, mat=mats["SummerFabric"])
    md.add_torus((0.0, 0.215, -0.005), 0.105, 0.014, maj_segs=20, min_segs=7, mat=mats["SummerTrim"], rot_euler=(-0.10, 0.0, 0.0))
    md.add_torus((0.0, -0.04, 0.0), 0.160, 0.020, maj_segs=24, min_segs=7, mat=mats["SummerTrim"], scale=(1.0, 1.0, 0.86))
    # Tied front bow
    md.add_sphere((0.05, -0.04, 0.148), (0.022, 0.020, 0.018), u_segs=8, v_segs=6, mat=mats["SummerTrim"])
    md.add_sphere((0.018, -0.032, 0.150), (0.038, 0.022, 0.014), u_segs=8, v_segs=6, mat=mats["SummerTrim"], rot_euler=(0.0, 0.0, 0.35))
    md.add_sphere((0.082, -0.032, 0.150), (0.038, 0.022, 0.014), u_segs=8, v_segs=6, mat=mats["SummerTrim"], rot_euler=(0.0, 0.0, -0.35))
    for side in (-1.0, 1.0):
        tail_pts = [(0.05, -0.052, 0.150), (0.05 + side * 0.018, -0.105, 0.162), (0.05 + side * 0.026, -0.150, 0.172)]
        md.add_tube(tail_pts, [0.011, 0.013, 0.008], radial_segs=6, mat=mats["SummerTrim"])
    objs["summerDress"] = md.finalize()

    return objs


def build_legs(mats, col):
    objs = []
    for label, side in (("L", -1.0), ("R", 1.0)):
        hip_p = (side * 0.102, 0.56, 0.0)
        knee_p = (side * 0.102, 0.30, 0.0)

        # Winter Upper Leg
        wu = MeshBuilder(f"Avatar_Leg{label}_Upper_Winter", hip_p, col)
        wu.add_lathe([(0.058, -0.26), (0.066, -0.13), (0.074, 0.0)], segs=14, mat=mats["Pants"])
        wu.add_sphere((0.0, 0.0, 0.0), 0.068, u_segs=10, v_segs=8, mat=mats["Pants"])
        objs.append(("winter", wu.finalize()))

        # Winter Lower Leg + Fur-Cuffed Leather Boot (sole bottom strictly at local y = -0.300 -> world y = 0)
        wl = MeshBuilder(f"Avatar_Leg{label}_Lower_Winter", knee_p, col)
        wl.add_sphere((0.0, 0.0, 0.0), 0.056, u_segs=8, v_segs=6, mat=mats["Pants"])
        wl.add_lathe([(0.052, -0.10), (0.056, 0.0)], segs=12, mat=mats["Pants"])
        wl.add_torus((0.0, -0.085, 0.0), 0.064, 0.022, maj_segs=14, min_segs=6, mat=mats["Fur"])
        wl.add_lathe([(0.066, -0.262), (0.062, -0.175), (0.060, -0.095)], segs=12, mat=mats["Boot"])
        for i in range(3):
            ly = -0.135 - i * 0.036
            wl.add_box((0.0, ly, 0.061), (0.048, 0.009, 0.014), mat=mats["Lace"], rot_euler=(0.0, 0.0, 0.18 if i % 2 == 0 else -0.18))
        # Smooth rounded boot foot vamp & cushioned toe box sitting cleanly on sole
        wl.add_sphere((0.0, -0.242, 0.044), (0.058, 0.046, 0.102), u_segs=12, v_segs=8, mat=mats["Boot"])
        wl.add_sphere((0.0, -0.252, 0.098), (0.052, 0.034, 0.048), u_segs=10, v_segs=6, mat=mats["Boot"])
        # Rounded flat sole resting at exact local y = -0.300
        wl.add_sphere((0.0, -0.285, 0.042), (0.062, 0.015, 0.112), u_segs=12, v_segs=6, mat=mats["BootSole"])
        objs.append(("winter", wl.finalize()))

        # Summer Upper Leg (Shorts cuff + bare thigh)
        su = MeshBuilder(f"Avatar_Leg{label}_Upper_Summer", hip_p, col)
        su.add_lathe([(0.068, -0.14), (0.075, 0.0)], segs=14, mat=mats["SummerShorts"])
        su.add_lathe([(0.054, -0.26), (0.062, -0.135)], segs=14, mat=mats["SkinLeg"])
        objs.append(("summer", su.finalize()))

        # Summer Lower Leg (bare knee/calf + crew sock + low-top sneaker, sole bottom strictly at local y = -0.300)
        sl = MeshBuilder(f"Avatar_Leg{label}_Lower_Summer", knee_p, col)
        sl.add_sphere((0.0, 0.0, 0.0), 0.053, u_segs=12, v_segs=8, mat=mats["SkinLeg"])
        sl.add_lathe([(0.046, -0.172), (0.052, -0.09), (0.054, 0.0)], segs=14, mat=mats["SkinLeg"])
        sl.add_lathe([(0.052, -0.228), (0.051, -0.168)], segs=14, mat=mats["Sock"])
        sl.add_capsule((0.0, -0.244, -0.006), (0.0, -0.244, 0.092), 0.054, 0.048, radial_segs=12, mat=mats["Sneaker"])
        sl.add_box((0.0, -0.242, 0.036), (0.112, 0.022, 0.088), mat=mats["SneakerTrim"])
        sl.add_box((0.0, -0.286, 0.038), (0.112, 0.028, 0.215), mat=mats["Sock"])
        objs.append(("summer", sl.finalize()))

    return objs


def build_arms(mats, col):
    objs = []
    for label, side in (("L", -1.0), ("R", 1.0)):
        sh_p = (side * 0.188, 0.968, 0.0)
        el_p = (side * 0.224, 0.793, 0.008)

        # Winter Upper Arm
        wu = MeshBuilder(f"Avatar_Arm{label}_Upper_Winter", sh_p, col)
        wu.add_capsule((side * 0.004, -0.02, 0.0), (side * 0.034, -0.168, 0.006), 0.052, 0.046, radial_segs=12, mat=mats["Coat"])
        objs.append(("winter", wu.finalize()))

        # Winter Lower Arm + Fur Cuff + Insulated Glove
        wl = MeshBuilder(f"Avatar_Arm{label}_Lower_Winter", el_p, col)
        wl.add_capsule((0.0, -0.005, 0.0), (side * 0.020, -0.130, 0.024), 0.045, 0.041, radial_segs=12, mat=mats["Coat"])
        wl.add_torus((side * 0.020, -0.135, 0.024), 0.044, 0.017, maj_segs=14, min_segs=7, mat=mats["Fur"])
        wl.add_sphere((side * 0.022, -0.175, 0.032), (0.032, 0.042, 0.036), u_segs=10, v_segs=8, mat=mats["CoatAccent"])
        wl.add_capsule((side * 0.022, -0.192, 0.038), (side * 0.022, -0.222, 0.048), 0.026, 0.022, radial_segs=8, mat=mats["CoatAccent"])
        wl.add_capsule((side * 0.004, -0.166, 0.052), (side * -0.008, -0.184, 0.068), 0.014, 0.011, radial_segs=7, mat=mats["CoatAccent"])
        objs.append(("winter", wl.finalize()))

        # Summer Upper Arm (short sleeve cap + bare arm)
        su = MeshBuilder(f"Avatar_Arm{label}_Upper_Summer", sh_p, col)
        su.add_capsule((side * 0.003, -0.018, 0.0), (side * 0.018, -0.088, 0.002), 0.053, 0.049, radial_segs=12, mat=mats["SummerFabric"])
        su.add_capsule((side * 0.018, -0.084, 0.002), (side * 0.035, -0.170, 0.006), 0.040, 0.036, radial_segs=12, mat=mats["SkinLeg"])
        objs.append(("summer", su.finalize()))

        # Summer Lower Arm (sculpted bare forearm + palm + thumb + 4 fingers)
        sl = MeshBuilder(f"Avatar_Arm{label}_Lower_Summer", el_p, col)
        sl.add_capsule((0.0, -0.004, 0.0), (side * 0.021, -0.138, 0.025), 0.036, 0.028, radial_segs=10, mat=mats["SkinLeg"])
        sl.add_sphere((side * 0.022, -0.168, 0.031), (0.024, 0.033, 0.030), u_segs=10, v_segs=8, mat=mats["SkinLeg"])
        # Thumb
        sl.add_capsule((side * 0.005, -0.164, 0.050), (side * -0.009, -0.186, 0.064), 0.011, 0.0085, radial_segs=6, mat=mats["SkinLeg"])
        # 4 sculpted gently curled fingers
        finger_offsets = (-0.019, -0.006, 0.007, 0.019)
        finger_lens = (0.038, 0.043, 0.040, 0.032)
        for fo, fl in zip(finger_offsets, finger_lens):
            p_start = (side * 0.022 + fo * 0.35, -0.190, 0.031 + fo * 0.92)
            p_end = (side * 0.020 + fo * 0.35, -0.190 - fl, 0.040 + fo * 0.92)
            sl.add_capsule(p_start, p_end, 0.008, 0.0062, radial_segs=6, mat=mats["SkinLeg"])
        objs.append(("summer", sl.finalize()))

    return objs


def build_hair(mats, col):
    """5 sculpted hair styles strictly clear of forehead, eyebrows & eyes!"""
    pivot = (0.0, 1.05, 0.0)
    out = {}

    # Shared Scalp (high hairline above y=0.315 on front face, full back nape shell)
    ms = MeshBuilder("Avatar_Hair_Scalp", pivot, col)
    # High crown dome tilted slightly backward so front hairline clears brows completely
    ms.add_sphere((0.0, 0.232, -0.020), (0.220, 0.214, 0.218), u_segs=22, v_segs=12, mat=mats["HairRoot"], rot_euler=(-0.38, 0.0, 0.0), theta_range=(0.0, math.pi * 0.48))
    # Back nape shell strictly behind ears (z <= 0)
    ms.add_sphere((0.0, 0.212, -0.010), (0.220, 0.212, 0.214), u_segs=16, v_segs=10, mat=mats["HairRoot"], phi_range=(math.pi * 1.02, math.pi * 1.98), theta_range=(math.pi * 0.24, math.pi * 0.78))
    # High side-swept temple wisps framing forehead above brows
    bang_defs = [
        [(-0.015, 0.408, 0.095), (-0.095, 0.372, 0.162), (-0.156, 0.318, 0.132)],
        [(-0.036, 0.402, 0.080), (-0.118, 0.356, 0.146), (-0.174, 0.302, 0.112)],
        [(0.015, 0.410, 0.100), (0.088, 0.375, 0.165), (0.152, 0.320, 0.138)],
        [(0.034, 0.404, 0.085), (0.110, 0.362, 0.152), (0.170, 0.306, 0.120)],
        [(0.005, 0.416, 0.110), (0.058, 0.386, 0.174), (0.120, 0.342, 0.154)],
    ]
    for bd in bang_defs:
        pts = catmull_rom_sample(bd, samples_per_seg=4)
        radii = [0.024 * (1.0 - 0.56 * (i / (len(pts) - 1))) + 0.008 * math.sin((i / (len(pts) - 1)) * math.pi) for i in range(len(pts))]
        ms.add_tube(pts, radii, radial_segs=7, mat=mats["HairRoot"])
    out["scalp"] = ms.finalize()

    # 1. Twin Woven Braids (L & R)
    for label, side, s_idx in (("L", -1.0, 0), ("R", 1.0, 1)):
        mb = MeshBuilder(f"Avatar_Hair_Braids_{label}", pivot, col)
        bx, by, bz = side * 0.192, 0.18, -0.025
        for s in range(3):
            phase = (s / 3.0) * math.tau
            pts = []
            for k in range(13):
                t = k / 12.0
                tw = t * math.pi * 5.0 + phase
                pts.append((
                    bx + side * t * 0.052 + math.cos(tw) * 0.021 * (1.0 - t * 0.28),
                    by - t * 0.42,
                    bz + t * 0.030 + math.sin(tw) * 0.021 * (1.0 - t * 0.28),
                ))
            radii = [0.023 * (1.0 - 0.36 * (i / (len(pts) - 1))) for i in range(len(pts))]
            m = mats[f"HairTip_{s_idx}"] if s == 2 else mats["HairRoot"]
            mb.add_tube(pts, radii, radial_segs=5, mat=m)
        mb.add_torus((bx + side * 0.046, by - 0.36, bz + 0.025), 0.030, 0.012, maj_segs=10, min_segs=5, mat=mats["HairTiePink"])
        for t_idx in (-1, 0, 1):
            t_pts = catmull_rom_sample([
                (bx + side * 0.046, by - 0.36, bz + 0.025),
                (bx + side * 0.052 + t_idx * 0.016, by - 0.43, bz + 0.036),
                (bx + side * 0.054 + t_idx * 0.022, by - 0.49, bz + 0.046),
            ], samples_per_seg=2)
            t_r = [0.020 * (1.0 - 0.78 * (i / (len(t_pts) - 1))) for i in range(len(t_pts))]
            mb.add_tube(t_pts, t_r, radial_segs=5, mat=mats[f"HairTip_{(t_idx + 1) % 3}"])
        out[f"braids_{label}"] = mb.finalize()

    # 2. High Bouncy Pigtails (L & R)
    for label, side, s_idx in (("L", -1.0, 0), ("R", 1.0, 1)):
        mp = MeshBuilder(f"Avatar_Hair_Pigtails_{label}", pivot, col)
        px, py, pz = side * 0.214, 0.29, -0.025
        mp.add_torus((px, py, pz), 0.042, 0.017, maj_segs=10, min_segs=5, mat=mats["HairTiePink"] if s_idx == 0 else mats["HairTieBlue"], rot_euler=(0.0, 0.0, math.pi * 0.5))
        for i in range(4):
            ctrl = [
                (px, py, pz),
                (px + side * (0.085 + i * 0.016), py + 0.04 - i * 0.022, pz + (i - 1.5) * 0.028),
                (px + side * (0.145 + i * 0.018), py - 0.08 - i * 0.032, pz + (i - 1.5) * 0.042),
                (px + side * (0.125 + i * 0.014), py - 0.22 - i * 0.024, pz + (i - 1.5) * 0.034),
            ]
            pts = catmull_rom_sample(ctrl, samples_per_seg=3)
            radii = [0.035 * (1.0 - 0.72 * (k / (len(pts) - 1))) for k in range(len(pts))]
            m = mats[f"HairTip_{i % 3}"] if i >= 1 else mats["HairRoot"]
            mp.add_tube(pts, radii, radial_segs=6, mat=m)
        out[f"pigtails_{label}"] = mp.finalize()

    # 3. Long Flowing Locks
    ml = MeshBuilder("Avatar_Hair_Long", pivot, col)
    count = 9
    for i in range(count):
        frac = (i / (count - 1)) - 0.5
        x = frac * 0.34
        z = -math.cos(frac * math.pi) * 0.09 - 0.10
        length = 0.46 + (1.0 - abs(frac)) * 0.14
        ctrl = [
            (x * 0.85, 0.29, z + 0.02),
            (x * 1.05, 0.22 - length * 0.32, z - 0.035),
            (x * 1.15 + math.sin(i) * 0.022, 0.22 - length * 0.68, z - 0.015),
            (x * 1.08, 0.22 - length, z - 0.045),
        ]
        pts = catmull_rom_sample(ctrl, samples_per_seg=3)
        radii = [0.034 * (1.0 - 0.72 * (k / (len(pts) - 1))) + 0.008 * math.sin((k / (len(pts) - 1)) * math.pi) for k in range(len(pts))]
        ml.add_tube(pts, radii, radial_segs=5, mat=mats[f"HairTip_{i % 3}"])
    out["long"] = ml.finalize()

    # 4. Curly Ringlets (strictly back & sides, never touching eyes/face)
    mc = MeshBuilder("Avatar_Hair_Curly", pivot, col)
    for i in range(12):
        a = (i / 12.0) * math.tau
        if math.sin(a) > 0.22:
            continue
        r = 0.215
        pts = []
        for k in range(10):
            t = k / 9.0
            sp = t * math.pi * 3.5
            pts.append((
                math.cos(a) * r + math.cos(sp) * 0.026,
                0.29 - t * 0.28,
                math.sin(a) * r * 0.9 - 0.045 + math.sin(sp) * 0.026,
            ))
        radii = [0.030 * (1.0 - 0.56 * (k / (len(pts) - 1))) for k in range(len(pts))]
        mc.add_tube(pts, radii, radial_segs=5, mat=mats[f"HairTip_{i % 3}"])
    out["curly"] = mc.finalize()

    # 5. Sleek Layered Bob
    mbob = MeshBuilder("Avatar_Hair_Bob", pivot, col)
    for i in range(-4, 5):
        angle = (i / 4.0) * math.pi * 0.64
        x = math.sin(angle) * 0.218
        z = -math.cos(angle) * 0.205 - 0.015
        ctrl = [
            (x * 0.92, 0.30, z * 0.90),
            (x * 1.08, 0.18, z * 1.04),
            (x * 0.96, 0.06, z * 0.95),
        ]
        pts = catmull_rom_sample(ctrl, samples_per_seg=3)
        radii = [0.036 * (1.0 - 0.50 * (k / (len(pts) - 1))) for k in range(len(pts))]
        mbob.add_tube(pts, radii, radial_segs=6, mat=mats[f"HairTip_{(i + 4) % 3}"])
    out["bob"] = mbob.finalize()

    return out


def build_accessories(mats, col):
    head_p = (0.0, 1.05, 0.0)
    torso_p = (0.0, 0.78, 0.0)
    out = {}

    # 1. Knit Beanie (widened dome + rolled brim clearance so zero hair/crown clips!)
    mb = MeshBuilder("Avatar_Acc_Beanie", head_p, col)
    mb.add_sphere((0.0, 0.302, -0.026), (0.248, 0.244, 0.250), u_segs=18, v_segs=10, mat=mats["BeanieRed"], rot_euler=(-0.20, 0.0, 0.0), theta_range=(0.0, math.pi * 0.56))
    mb.add_torus((0.0, 0.312, -0.016), 0.234, 0.046, maj_segs=18, min_segs=8, mat=mats["Fur"], rot_euler=(-0.18, 0.0, 0.0))
    mb.add_sphere((0.0, 0.542, -0.088), 0.062, u_segs=10, v_segs=8, mat=mats["Fur"])
    out["beanie"] = mb.finalize()

    # 2. Starlight Crown
    mc = MeshBuilder("Avatar_Acc_Crown", head_p, col)
    mc.add_torus((0.0, 0.425, 0.008), 0.165, 0.018, maj_segs=22, min_segs=8, mat=mats["CrownGold"])
    for i in range(6):
        a = (i / 6.0) * math.tau
        px, pz = math.cos(a) * 0.16, math.sin(a) * 0.16 + 0.008
        h = 0.11 if i % 2 == 0 else 0.07
        mc.add_cone((px, 0.428, pz), 0.026, h, segs=6, mat=mats["CrownGold"])
        if i % 2 == 0:
            mc.add_sphere((px, 0.542, pz), 0.020, u_segs=6, v_segs=4, mat=mats["GemPink"] if i == 0 else mats["GemCyan"])
    out["crown"] = mc.finalize()

    # 3. Flower Garland
    mg = MeshBuilder("Avatar_Acc_Garland", head_p, col)
    mg.add_torus((0.0, 0.386, 0.0), 0.215, 0.018, maj_segs=22, min_segs=7, mat=mats["VineGreen"], rot_euler=(-0.12, 0.0, 0.0))
    f_mats = [mats["FlowerPink"], mats["FlowerYellow"], mats["FlowerWhite"], mats["FlowerLilac"]]
    for i in range(8):
        a = (i / 8.0) * math.tau
        fx, fy, fz = math.cos(a) * 0.224, 0.400 + math.sin(a) * 0.012, math.sin(a) * 0.205
        fm = f_mats[i % len(f_mats)]
        mg.add_sphere((fx, fy, fz), (0.032, 0.032, 0.016), u_segs=8, v_segs=6, mat=fm, rot_euler=(0.0, -a + math.pi * 0.5, 0.0))
        mg.add_sphere((fx * 1.07, fy + 0.004, fz * 1.07), 0.013, u_segs=6, v_segs=5, mat=mats["FlowerYellow"])
    out["garland"] = mg.finalize()

    # 4. Crystal Cape (torso pivot)
    mcape = MeshBuilder("Avatar_Acc_Cape", torso_p, col)
    segs_u, segs_v = 16, 8
    mi = mcape.mat_idx(mats["CapeCyan"])
    grid = []
    for iv in range(segs_v + 1):
        tv = iv / segs_v
        y = 0.24 - tv * 0.58
        r = 0.145 + tv * 0.195
        z_back = -0.05 - tv * 0.16
        row = []
        for iu in range(segs_u + 1):
            tu = (iu / segs_u) - 0.5
            ang = tu * math.pi * 0.72
            pleat = math.sin(tu * math.pi * 6.0) * 0.014 * tv
            x = math.sin(ang) * (r + pleat)
            z = -math.cos(ang) * (r * 0.52 + pleat) + z_back
            row.append(mcape.bm.verts.new(t2b(x, y, z)))
        grid.append(row)
    for iv in range(segs_v):
        for iu in range(segs_u):
            mcape._add_face(
                (grid[iv][iu], grid[iv][iu + 1], grid[iv + 1][iu + 1], grid[iv + 1][iu]),
                ((iu / segs_u, iv / segs_v), ((iu + 1) / segs_u, iv / segs_v), ((iu + 1) / segs_u, (iv + 1) / segs_v), (iu / segs_u, (iv + 1) / segs_v)),
                mi,
            )
    out["cape"] = mcape.finalize()

    # 5. Fairy Wings (pivots (±0.06, 0.92, -0.17))
    for label, side in (("L", -1.0), ("R", 1.0)):
        mw = MeshBuilder(f"Avatar_Acc_Wing_{label}", (side * 0.06, 0.92, -0.17), col)
        mw.add_sphere((side * 0.20, 0.10, -0.03), (0.24, 0.15, 0.016), u_segs=14, v_segs=8, mat=mats["WingLilac"], rot_euler=(0.0, 0.0, side * 0.45))
        mw.add_sphere((side * 0.15, -0.08, -0.02), (0.145, 0.088, 0.013), u_segs=12, v_segs=6, mat=mats["WingLilac"], rot_euler=(0.0, 0.0, side * -0.35))
        out[f"wing_{label}"] = mw.finalize()

    # 6. Straw Sun Hat
    mh = MeshBuilder("Avatar_Acc_StrawHat", head_p, col)
    brim_prof = [(0.19, 0.34), (0.28, 0.328), (0.38, 0.312)]

    def wave_deform(x, y, z, a, t):
        y += math.sin(a * 5.0) * 0.014 * t
        return (x, y, z)

    mh.add_lathe(brim_prof, segs=26, mat=mats["Straw"], offset=(0.0, 0.0, -0.02), deform_fn=wave_deform, cap_bottom=False, cap_top=False)
    mh.add_sphere((0.0, 0.335, -0.02), (0.214, 0.168, 0.214), u_segs=22, v_segs=10, mat=mats["Straw"], rot_euler=(-0.14, 0.0, 0.0), theta_range=(0.0, math.pi * 0.52))
    mh.add_torus((0.0, 0.355, -0.018), 0.212, 0.022, maj_segs=22, min_segs=8, mat=mats["RibbonRose"], rot_euler=(-0.14, 0.0, 0.0))
    mh.add_sphere((0.19, 0.36, 0.07), (0.022, 0.020, 0.018), u_segs=8, v_segs=6, mat=mats["RibbonRose"])
    mh.add_sphere((0.165, 0.368, 0.098), (0.038, 0.022, 0.014), u_segs=8, v_segs=6, mat=mats["RibbonRose"], rot_euler=(0.0, 0.75, 0.32))
    mh.add_sphere((0.215, 0.368, 0.042), (0.038, 0.022, 0.014), u_segs=8, v_segs=6, mat=mats["RibbonRose"], rot_euler=(0.0, 0.75, -0.32))
    out["strawHat"] = mh.finalize()

    # 7. Cool Sunglasses
    msun = MeshBuilder("Avatar_Acc_Sunglasses", head_p, col)
    for side in (-1.0, 1.0):
        msun.add_torus((side * 0.072, 0.214, 0.212), 0.056, 0.009, maj_segs=18, min_segs=6, mat=mats["FrameDark"], rot_euler=(math.pi * 0.5, 0.0, 0.0), scale=(1.06, 1.0, 0.84))
        msun.add_sphere((side * 0.072, 0.214, 0.215), (0.054, 0.044, 0.006), u_segs=14, v_segs=6, mat=mats["LensBlue"])
        msun.add_box((side * 0.132, 0.220, 0.118), (0.010, 0.012, 0.20), mat=mats["FrameDark"], rot_euler=(0.0, side * -0.18, 0.0))
    msun.add_box((0.0, 0.220, 0.216), (0.036, 0.010, 0.012), mat=mats["FrameDark"])
    out["sunglasses"] = msun.finalize()

    # 8. Rainbow Visor
    mv = MeshBuilder("Avatar_Acc_Visor", head_p, col)
    mv.add_sphere((0.0, 0.30, -0.02), (0.226, 0.198, 0.226), u_segs=20, v_segs=10, mat=mats["VisorPink"], rot_euler=(-0.18, 0.0, 0.0), theta_range=(0.0, math.pi * 0.5))
    visor_prof = [(0.195, 0.320), (0.245, 0.310), (0.295, 0.295)]
    mi_v = mv.mat_idx(mats["VisorGold"])
    v_segs = 14
    v_rings = []
    for rad, yy in visor_prof:
        ring = []
        for j in range(v_segs + 1):
            a = -0.62 + (j / v_segs) * 1.24
            x = math.sin(a) * rad
            z = math.cos(a) * rad + 0.02
            ring.append(mv.bm.verts.new(t2b(x, yy, z)))
        v_rings.append(ring)
    for r_i in range(len(v_rings) - 1):
        for j in range(v_segs):
            mv._add_face(
                (v_rings[r_i][j], v_rings[r_i][j + 1], v_rings[r_i + 1][j + 1], v_rings[r_i + 1][j]),
                ((j / v_segs, r_i / 2.0), ((j + 1) / v_segs, r_i / 2.0), ((j + 1) / v_segs, (r_i + 1) / 2.0), (j / v_segs, (r_i + 1) / 2.0)),
                mi_v,
            )
    mv.add_sphere((0.0, 0.402, 0.175), (0.032, 0.032, 0.014), u_segs=8, v_segs=6, mat=mats["Brass"])
    out["visor"] = mv.finalize()

    return out


# ---------------------------------------------------------------------------
# Studio Lighting & Cameras (unselected on GLB export)
# ---------------------------------------------------------------------------

def add_studio_setup(col):
    def add_area_light(name, loc_t, target_t, energy, size, color):
        ld = bpy.data.lights.new(name=name, type='AREA')
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = t2b(*loc_t)
        direction = Vector(t2b(*target_t)) - lo.location
        lo.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        col.objects.link(lo)
        return lo

    add_area_light("Key_Light", (2.1, 2.3, 2.4), (0.0, 0.85, 0.0), energy=140.0, size=1.8, color=(1.0, 0.96, 0.90))
    add_area_light("Fill_Light", (-2.2, 1.4, 1.8), (0.0, 0.85, 0.0), energy=58.0, size=2.4, color=(0.82, 0.90, 1.0))
    add_area_light("Rim_Light", (-0.8, 2.0, -2.4), (0.0, 1.05, 0.0), energy=95.0, size=1.6, color=(0.95, 0.92, 1.0))

    # Subtle preview floor disc (excluded from export)
    mb = MeshBuilder("Preview_Floor", (0.0, 0.0, 0.0), col)
    fmat = make_material("PreviewFloorMat", (0.86, 0.90, 0.95), roughness=0.92)
    mb.add_lathe([(0.01, -0.004), (1.35, -0.004)], segs=32, mat=fmat, cap_bottom=False, cap_top=True)
    mb.finalize()

    def add_cam(name, loc_t, target_t, lens=50.0):
        cd = bpy.data.cameras.new(name=name)
        cd.lens = lens
        co = bpy.data.objects.new(name, cd)
        co.location = t2b(*loc_t)
        direction = Vector(t2b(*target_t)) - co.location
        co.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        col.objects.link(co)
        return co

    cam_front34 = add_cam("Cam_Front34", (1.35, 1.08, 2.75), (0.0, 0.78, 0.0), lens=50.0)
    add_cam("Cam_FaceClose", (0.28, 1.32, 1.05), (0.0, 1.26, 0.04), lens=58.0)
    bpy.context.scene.camera = cam_front34

    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("StudioWorld")
        bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.76, 0.84, 0.94, 1.0)
        bg.inputs[1].default_value = 0.45


def tri_count(obj):
    return sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)


def main():
    clear_scene()
    mats = get_or_create_materials()

    avatar_col = bpy.data.collections.new("RiderAvatar")
    studio_col = bpy.data.collections.new("Studio")
    bpy.context.scene.collection.children.link(avatar_col)
    bpy.context.scene.collection.children.link(studio_col)

    export_objs = []
    preview_visible = set()

    head_obj = build_head(mats, avatar_col)
    export_objs.append(head_obj)
    preview_visible.add(head_obj.name)

    preview_eyes = build_preview_eyes(mats, studio_col)
    preview_visible.add(preview_eyes.name)

    torsos = build_torsos(mats, avatar_col)
    export_objs.extend(torsos.values())
    preview_visible.add(torsos["winter"].name)

    for variant, leg_obj in build_legs(mats, avatar_col):
        export_objs.append(leg_obj)
        if variant == "winter":
            preview_visible.add(leg_obj.name)

    for variant, arm_obj in build_arms(mats, avatar_col):
        export_objs.append(arm_obj)
        if variant == "winter":
            preview_visible.add(arm_obj.name)

    hair_objs = build_hair(mats, avatar_col)
    export_objs.extend(hair_objs.values())
    preview_visible.update({hair_objs["scalp"].name, hair_objs["braids_L"].name, hair_objs["braids_R"].name})

    acc_objs = build_accessories(mats, avatar_col)
    export_objs.extend(acc_objs.values())
    preview_visible.add(acc_objs["beanie"].name)

    add_studio_setup(studio_col)

    # Ensure ALL exportable avatar meshes are visible & selected during GLB export
    bpy.ops.object.select_all(action='DESELECT')
    total_tris = 0
    for obj in export_objs:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.select_set(True)
        total_tris += tri_count(obj)
    bpy.context.view_layer.objects.active = head_obj

    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_vertex_color='ACTIVE',
        use_selection=True,
    )

    # Hide alternate variants in Blender viewport/render so preview shows Winter Parka + Twin Braids + Knit Beanie
    for obj in export_objs:
        show = obj.name in preview_visible
        obj.hide_viewport = not show
        obj.hide_render = not show

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    glb_bytes = os.path.getsize(GLB_PATH) if os.path.exists(GLB_PATH) else 0
    print(f"[build_rider_avatar] Saved {BLEND_PATH}")
    print(f"[build_rider_avatar] Exported {GLB_PATH} ({glb_bytes:,} bytes, {len(export_objs)} objects, {total_tris:,} tris)")


if __name__ == "__main__":
    main()
