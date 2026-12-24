"""
Standalone Blender 5.3 script: Build reusable world props for Unicorn Island 3D
(BC Winter Quest) — instanced in Three.js with exact origins at (0,0,0).

Saves:
  assets/blender/world_props.blend
  public/models/world_props.glb

IMPORTANT: All exported meshes sit at location=(0,0,0) so GLTFLoader BufferGeometries
can be plugged directly into THREE.InstancedMesh with ZERO offset!

Objects (~2.8k–4.2k tris total, < 0.8 MB GLB):
  Spruce tree (base y=0, height ~6.4 m):
    Prop_Spruce_Trunk
    Prop_Spruce_Needles_Dark
    Prop_Spruce_Needles_Mid
    Prop_Spruce_WinterSnow
  Flowering bush (base y=0):
    Prop_Bush_Leaves
    Prop_Bush_Petals
    Prop_Bush_Centers
    Prop_Bush_WinterSnow
  Quest shrine (base y=0, crystal centered at (0,0,0)):
    Prop_Shrine_Base
    Prop_Shrine_Crystal
  Granite boulder (radius ~1.0 m, centered at (0,0,0)):
    Prop_Boulder_Rock
    Prop_Boulder_Moss
    Prop_Boulder_WinterSnow

NEVER calls bpy.ops.wm.read_factory_settings().
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = "/Users/nshah/.gemini/antigravity/scratch/bc-winter-quest"
BLEND_OUT = os.path.join(REPO_ROOT, "assets/blender/world_props.blend")
GLB_OUT = os.path.join(REPO_ROOT, "public/models/world_props.glb")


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


def make_mat(name, color, roughness=0.78, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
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
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def finish_mesh(name, bm, mat, smooth=True, collection=None):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.location = (0.0, 0.0, 0.0)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)
    if collection is not None:
        collection.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def add_drooping_tier(bm, y_center, radius, height, segs=12, seed=0.0):
    """Scalloped drooping BC spruce bough whorl matching biomes.js proportions."""
    rings = 3
    apex = bm.verts.new(Vector(t2b(0.0, y_center + height * 0.52, 0.0)))
    ring_verts = []
    for r_i in range(1, rings + 1):
        t = r_i / rings  # 0..1 top to skirt
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            lobe = math.sin(ang * 5.0 + seed) * 0.20 + math.cos(ang * 7.0 - seed * 1.4) * 0.10
            rad_here = radius * t * (1.0 + lobe * t)
            droop = (0.14 + max(0.0, lobe) * 0.52) * t * height
            y_here = y_center + height * 0.5 - t * height - droop * 0.72
            ring.append(bm.verts.new(Vector(t2b(math.cos(ang) * rad_here, y_here, math.sin(ang) * rad_here))))
        ring_verts.append(ring)

    # Top cone fan
    for s in range(segs):
        s_next = (s + 1) % segs
        bm.faces.new((apex, ring_verts[0][s_next], ring_verts[0][s]))
    # Side quads
    for r_i in range(len(ring_verts) - 1):
        r0 = ring_verts[r_i]
        r1 = ring_verts[r_i + 1]
        for s in range(segs):
            s_next = (s + 1) % segs
            bm.faces.new((r0[s], r0[s_next], r1[s_next], r1[s]))
    # Slight underside skirt cap for fuller silhouette
    bot_center = bm.verts.new(Vector(t2b(0.0, y_center - height * 0.36, 0.0)))
    bot_ring = ring_verts[-1]
    for s in range(segs):
        s_next = (s + 1) % segs
        bm.faces.new((bot_center, bot_ring[s], bot_ring[s_next]))


def add_snow_pillow(bm, y_base, radius, height, segs=10, seed=0.0):
    """Organic soft rounded snow cap resting atop a spruce bough tier."""
    apex = bm.verts.new(Vector(t2b(0.0, y_base + height, 0.0)))
    rings = []
    for r_i in (1, 2):
        phi = (r_i / 2.0) * (math.pi * 0.52)
        sr = math.sin(phi)
        cy = math.cos(phi)
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            puff = 1.0 + math.sin(ang * 5.0 + seed) * 0.14 + math.cos(ang * 3.0 - seed) * 0.08
            rad_here = radius * sr * puff
            y_here = y_base + height * cy
            ring.append(bm.verts.new(Vector(t2b(math.cos(ang) * rad_here, y_here, math.sin(ang) * rad_here))))
        rings.append(ring)
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((apex, rings[0][sn], rings[0][s]))
        bm.faces.new((rings[0][s], rings[0][sn], rings[1][sn], rings[1][s]))


def build_spruce(col, mats):
    """BC Spruce tree: base at y=0, height ~6.4 m (~650 tris total)."""
    bm_trunk = bmesh.new()
    bm_dark = bmesh.new()
    bm_mid = bmesh.new()
    bm_snow = bmesh.new()

    # Tapered cedar trunk with flared roots
    bmesh.ops.create_cone(
        bm_trunk, cap_ends=True, cap_tris=False, segments=8,
        radius1=0.31, radius2=0.06, depth=5.5,
        matrix=Matrix.Translation(Vector(t2b(0.0, 2.75, 0.0)))
    )
    # 4 subtle root buttresses grounded at y=0
    for i in range(4):
        ang = (i / 4.0) * math.pi * 2.0 + 0.35
        xf = (
            Matrix.Translation(Vector(t2b(math.cos(ang) * 0.24, 0.26, math.sin(ang) * 0.24)))
            @ Matrix.Rotation(ang, 4, "Z")
            @ Matrix.Rotation(0.32, 4, "Y")
        )
        bmesh.ops.create_cone(bm_trunk, cap_ends=True, cap_tris=False, segments=5,
                              radius1=0.14, radius2=0.06, depth=0.56, matrix=xf)

    tiers = [
        (1.75, 1.88, 1.48, bm_dark, 1.16, 0.34, 0.4),
        (2.55, 1.60, 1.38, bm_dark, 0.99, 0.30, 1.7),
        (3.30, 1.34, 1.30, bm_mid, 0.83, 0.28, 2.9),
        (4.00, 1.08, 1.22, bm_mid, 0.67, 0.25, 4.2),
        (4.65, 0.80, 1.12, bm_mid, 0.49, 0.22, 5.5),
        (5.28, 0.50, 1.02, bm_mid, 0.31, 0.20, 6.8),
    ]
    for y_c, r, h, target_bm, pr, ph, seed in tiers:
        add_drooping_tier(target_bm, y_c, r, h, segs=12, seed=seed)
        add_snow_pillow(bm_snow, y_c + h * 0.24, pr * 1.14, ph * 1.32, segs=10, seed=seed + 0.4)

    # Top spire tip reaching ~6.4 m
    bmesh.ops.create_cone(
        bm_mid, cap_ends=True, cap_tris=False, segments=8,
        radius1=0.22, radius2=0.02, depth=0.72,
        matrix=Matrix.Translation(Vector(t2b(0.0, 6.02, 0.0)))
    )

    finish_mesh("Prop_Spruce_Trunk", bm_trunk, mats["bark"], smooth=True, collection=col)
    finish_mesh("Prop_Spruce_Needles_Dark", bm_dark, mats["spruce_dark"], smooth=True, collection=col)
    finish_mesh("Prop_Spruce_Needles_Mid", bm_mid, mats["spruce_mid"], smooth=True, collection=col)
    finish_mesh("Prop_Spruce_WinterSnow", bm_snow, mats["snow"], smooth=True, collection=col)


def build_bush(col, mats):
    """Flowering bush: base at y=0 (~350 tris total)."""
    bm_leaves = bmesh.new()
    bm_petals = bmesh.new()
    bm_centers = bmesh.new()
    bm_snow = bmesh.new()

    puffs = [
        (0.0, 0.36, 0.0, 0.64, 0.44, 0.58),
        (-0.36, 0.26, 0.14, 0.48, 0.38, 0.46),
        (0.34, 0.27, -0.12, 0.46, 0.36, 0.48),
    ]
    for px, py, pz, sx, sy, sz in puffs:
        xf = Matrix.Translation(Vector(t2b(px, py, pz))) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.create_icosphere(bm_leaves, subdivisions=1, radius=1.0, matrix=xf)

    # Subtle vertex perturbation on leaves for organic silhouette
    rng = random.Random(17)
    for v in bm_leaves.verts:
        scale = rng.uniform(0.92, 1.08)
        v.co.x *= scale
        v.co.y *= scale
        if v.co.z < 0.02:
            v.co.z = 0.02  # keep grounded cleanly above y=0

    # 6 sculpted 5-petal blossoms perched naturally over the shrub crown
    bloom_offsets = [
        (0.02, 0.74, 0.04),
        (-0.36, 0.58, 0.22),
        (0.38, 0.60, 0.12),
        (-0.18, 0.62, -0.32),
        (0.28, 0.56, -0.26),
        (0.00, 0.48, 0.48),
    ]
    for bi, (fx, fy, fz) in enumerate(bloom_offsets):
        # 5 radial flat cupped petals
        for p in range(5):
            ang = (p / 5.0) * math.pi * 2.0 + bi * 0.45
            ox = fx + math.cos(ang) * 0.082
            oz = fz + math.sin(ang) * 0.082
            xf = (
                Matrix.Translation(Vector(t2b(ox, fy, oz)))
                @ Matrix.Rotation(ang, 4, "Z")
                @ Matrix.Diagonal((0.068, 0.048, 0.026, 1.0))
            )
            bmesh.ops.create_icosphere(bm_petals, subdivisions=1, radius=1.0, matrix=xf)
        # Golden center button
        xf_c = Matrix.Translation(Vector(t2b(fx, fy + 0.025, fz))) @ Matrix.Diagonal((0.048, 0.048, 0.032, 1.0))
        bmesh.ops.create_icosphere(bm_centers, subdivisions=1, radius=1.0, matrix=xf_c)

    # Soft winter snow dusting cushion on top
    add_snow_pillow(bm_snow, 0.52, 0.46, 0.22, segs=10, seed=0.8)

    finish_mesh("Prop_Bush_Leaves", bm_leaves, mats["bush_leaf"], smooth=True, collection=col)
    finish_mesh("Prop_Bush_Petals", bm_petals, mats["bush_petal"], smooth=True, collection=col)
    finish_mesh("Prop_Bush_Centers", bm_centers, mats["bush_center"], smooth=True, collection=col)
    finish_mesh("Prop_Bush_WinterSnow", bm_snow, mats["snow"], smooth=True, collection=col)


def build_shrine(col, mats):
    """Quest shrine pedestal (base y=0) + 5-prism quartz crystal cluster centered at (0,0,0)."""
    bm_base = bmesh.new()
    bm_crystal = bmesh.new()

    # Octagonal stepped stone plinth (matches biomes.js buildQuestShrine)
    bmesh.ops.create_cone(
        bm_base, cap_ends=True, cap_tris=False, segments=8,
        radius1=1.35, radius2=1.08, depth=0.46,
        matrix=Matrix.Translation(Vector(t2b(0.0, 0.23, 0.0)))
    )
    bmesh.ops.create_cone(
        bm_base, cap_ends=True, cap_tris=False, segments=8,
        radius1=1.10, radius2=1.02, depth=0.14,
        matrix=Matrix.Translation(Vector(t2b(0.0, 0.51, 0.0)))
    )
    # Chamfered marble/slate collar pedestal
    bmesh.ops.create_cone(
        bm_base, cap_ends=True, cap_tris=False, segments=8,
        radius1=0.86, radius2=0.66, depth=0.68,
        matrix=Matrix.Translation(Vector(t2b(0.0, 0.88, 0.0)))
    )
    bmesh.ops.create_cone(
        bm_base, cap_ends=True, cap_tris=False, segments=8,
        radius1=0.72, radius2=0.62, depth=0.12,
        matrix=Matrix.Translation(Vector(t2b(0.0, 1.24, 0.0)))
    )
    # 4 decorative carved buttress fins around the collar
    for i in range(4):
        ang = (i / 4.0) * math.pi * 2.0 + math.pi * 0.25
        xf = (
            Matrix.Translation(Vector(t2b(math.cos(ang) * 0.78, 0.68, math.sin(ang) * 0.78)))
            @ Matrix.Rotation(-ang, 4, "Z")
            @ Matrix.Diagonal((0.28, 0.16, 0.56, 1.0))
        )
        bmesh.ops.create_cube(bm_base, size=1.0, matrix=xf)

    # Organic 5-prism natural hexagonal quartz cluster centered at (0,0,0)
    prisms = [
        (0.0, 0.0, 1.12, 0.20, 0.04, 0.03),
        (0.18, 0.08, 0.80, 0.14, 0.18, -0.28),
        (-0.17, 0.11, 0.70, 0.13, 0.22, 0.26),
        (0.06, -0.19, 0.66, 0.12, -0.28, -0.12),
        (-0.14, -0.14, 0.54, 0.11, -0.22, 0.24),
    ]
    for idx, (px, pz, h, r, rx, rz) in enumerate(prisms):
        body_h = h * 0.72
        tip_h = h * 0.34
        # Center vertical cluster around y=0
        y_off = -0.34
        r_mat = Euler((rx, rz, idx * 0.7), "XYZ").to_matrix().to_4x4()
        base_xf = Matrix.Translation(Vector(t2b(px, y_off, pz))) @ r_mat

        bmesh.ops.create_cone(
            bm_crystal, cap_ends=True, cap_tris=False, segments=6,
            radius1=r, radius2=r * 0.88, depth=body_h,
            matrix=base_xf @ Matrix.Translation(Vector((0.0, 0.0, body_h * 0.5)))
        )
        bmesh.ops.create_cone(
            bm_crystal, cap_ends=True, cap_tris=False, segments=6,
            radius1=r * 0.88, radius2=0.008, depth=tip_h,
            matrix=base_xf @ Matrix.Translation(Vector((0.0, 0.0, body_h + tip_h * 0.5)))
        )

    finish_mesh("Prop_Shrine_Base", bm_base, mats["stone"], smooth=False, collection=col)
    finish_mesh("Prop_Shrine_Crystal", bm_crystal, mats["crystal"], smooth=False, collection=col)


def build_boulder(col, mats):
    """Granite boulder: radius ~1.0 m centered at (0,0,0) (~300 tris total)."""
    bm_rock = bmesh.new()
    bm_moss = bmesh.new()
    bm_snow = bmesh.new()

    bmesh.ops.create_icosphere(bm_rock, subdivisions=2, radius=1.0)
    for v in bm_rock.verts:
        x, y, z = v.co.x, v.co.z, -v.co.y  # inspect in Three.js space
        n = (
            1.0
            + math.sin(x * 2.4 + 0.7) * 0.16
            + math.cos(z * 2.9 - 0.9) * 0.14
            + math.sin(y * 3.1 + 0.5) * 0.10
        )
        v.co = Vector(t2b(x * n * 1.14, y * n * 0.72, z * n))

    # Sheltered olive moss patch on lower flank
    xf_m = Matrix.Translation(Vector(t2b(0.52, -0.06, 0.30))) @ Matrix.Diagonal((0.40, 0.36, 0.24, 1.0))
    bmesh.ops.create_icosphere(bm_moss, subdivisions=1, radius=1.0, matrix=xf_m)

    # Rounded snow cap hugging top face
    add_snow_pillow(bm_snow, 0.34, 0.96, 0.38, segs=12, seed=0.5)

    finish_mesh("Prop_Boulder_Rock", bm_rock, mats["granite"], smooth=True, collection=col)
    finish_mesh("Prop_Boulder_Moss", bm_moss, mats["moss"], smooth=True, collection=col)
    finish_mesh("Prop_Boulder_WinterSnow", bm_snow, mats["snow"], smooth=True, collection=col)


def setup_studio(col):
    key_data = bpy.data.lights.new("Studio_Key", type="SUN")
    key_data.energy = 3.5
    key_data.color = (1.0, 0.95, 0.86)
    key_obj = bpy.data.objects.new("Studio_Key", key_data)
    key_obj.rotation_euler = Euler((math.radians(52), 0.0, math.radians(-38)), "XYZ")
    col.objects.link(key_obj)

    fill_data = bpy.data.lights.new("Studio_Fill", type="AREA")
    fill_data.energy = 380.0
    fill_data.size = 10.0
    fill_data.color = (0.80, 0.90, 1.0)
    fill_obj = bpy.data.objects.new("Studio_Fill", fill_data)
    fill_obj.location = Vector(t2b(-7.0, 6.0, 8.0))
    fill_obj.rotation_euler = (Vector(t2b(0.0, 2.0, 0.0)) - fill_obj.location).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(fill_obj)

    cam_data = bpy.data.cameras.new("Cam_Front34")
    cam_data.lens = 35.0
    cam_obj = bpy.data.objects.new("Cam_Front34", cam_data)
    cam_obj.location = Vector(t2b(7.2, 4.6, 10.5))
    cam_obj.rotation_euler = (Vector(t2b(0.0, 2.2, 0.0)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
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

    mesh_col = bpy.data.collections.new("Props_Export")
    studio_col = bpy.data.collections.new("Studio")
    bpy.context.scene.collection.children.link(mesh_col)
    bpy.context.scene.collection.children.link(studio_col)

    mats = {
        "bark": make_mat("Prop_Bark", (0.34, 0.23, 0.16), roughness=0.92),
        "spruce_dark": make_mat("Prop_SpruceDark", (0.10, 0.27, 0.18), roughness=0.86),
        "spruce_mid": make_mat("Prop_SpruceMid", (0.15, 0.36, 0.24), roughness=0.84),
        "snow": make_mat("Prop_WinterSnow", (0.94, 0.97, 1.0), roughness=0.64),
        "bush_leaf": make_mat("Prop_BushLeaf", (0.18, 0.50, 0.29), roughness=0.84),
        "bush_petal": make_mat("Prop_BushPetal", (1.0, 1.0, 1.0), roughness=0.46),
        "bush_center": make_mat("Prop_BushCenter", (0.98, 0.85, 0.24), roughness=0.42, emission=(0.95, 0.62, 0.08), emission_strength=0.18),
        "stone": make_mat("Prop_ShrineStone", (0.64, 0.68, 0.74), roughness=0.72, metallic=0.08),
        "crystal": make_mat("Prop_ShrineCrystal", (0.58, 0.85, 1.0), roughness=0.08, metallic=0.22, emission=(0.45, 0.78, 1.0), emission_strength=0.45, alpha=0.88),
        "granite": make_mat("Prop_Granite", (0.38, 0.42, 0.48), roughness=0.88),
        "moss": make_mat("Prop_Moss", (0.24, 0.36, 0.24), roughness=0.94),
    }

    build_spruce(mesh_col, mats)
    build_bush(mesh_col, mats)
    build_shrine(mesh_col, mats)
    build_boulder(mesh_col, mats)
    setup_studio(studio_col)

    # First export GLB with ALL props cleanly centered at (0,0,0)!
    bpy.ops.object.select_all(action="DESELECT")
    total_tris = 0
    for obj in mesh_col.objects:
        if obj.type == "MESH":
            obj.select_set(True)
            obj.data.calc_loop_triangles()
            total_tris += len(obj.data.loop_triangles)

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

    # Arrange props side-by-side ONLY for the saved .blend visual showcase render!
    layout_offsets = {
        "Prop_Spruce_": (-3.4, 0.0, 0.0),
        "Prop_Bush_": (-0.2, 0.0, 0.8),
        "Prop_Shrine_": (2.2, 0.0, 0.0),
        "Prop_Boulder_": (4.8, 0.7, 0.2),
    }
    for obj in mesh_col.objects:
        if obj.type != "MESH":
            continue
        for prefix, off in layout_offsets.items():
            if obj.name.startswith(prefix):
                oy = 1.48 if obj.name == "Prop_Shrine_Crystal" else off[1]
                obj.location = Vector(t2b(off[0], oy, off[2]))
                break

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

    size_bytes = os.path.getsize(GLB_OUT) if os.path.exists(GLB_OUT) else 0
    print(f"[build_world_props] Saved {BLEND_OUT}")
    print(f"[build_world_props] Exported {GLB_OUT} ({size_bytes} bytes, {total_tris} tris)")
    return {"blend": BLEND_OUT, "glb": GLB_OUT, "bytes": size_bytes, "tris": total_tris,
            "objects": [o.name for o in mesh_col.objects if o.type == "MESH"]}


if __name__ == "__main__":
    main()
