import math

import bpy
import common
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler

FIT_MARGIN = 0.03
FOOT_MARGIN = 0.005


def configure(width, height, samples=64):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = samples
    scene.render.film_transparent = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    return scene


def ray_traced(samples=128):
    scene = bpy.context.scene
    scene.eevee.taa_render_samples = samples
    scene.eevee.use_raytracing = True
    scene.eevee.ray_tracing_method = "SCREEN"
    scene.eevee.use_fast_gi = True
    scene.eevee.fast_gi_method = "GLOBAL_ILLUMINATION"
    scene.eevee.fast_gi_distance = 0.6
    scene.eevee.use_shadows = True
    scene.eevee.shadow_ray_count = 3
    scene.eevee.shadow_step_count = 12
    return scene


def world(color, strength):
    sky = bpy.data.worlds.new("Sky")
    sky.use_nodes = True
    background = sky.node_tree.nodes["Background"]
    background.inputs[0].default_value = common.srgb(color)
    background.inputs[1].default_value = strength
    bpy.context.scene.world = sky


def gradient_world(ground, horizon, zenith, strength):
    sky = bpy.data.worlds.new("Sky")
    sky.use_nodes = True
    nodes, links = sky.node_tree.nodes, sky.node_tree.links
    direction = nodes.new("ShaderNodeTexCoord")
    height = nodes.new("ShaderNodeSeparateXYZ")
    to_unit = nodes.new("ShaderNodeMapRange")
    to_unit.inputs["From Min"].default_value = -1.0
    ramp = nodes.new("ShaderNodeValToRGB")
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.46, common.srgb(ground)
    stops[1].position, stops[1].color = 0.80, common.srgb(zenith)
    horizon_stop = stops.new(0.52)
    horizon_stop.color = common.srgb(horizon)
    background = nodes["Background"]
    background.inputs[1].default_value = strength
    links.new(direction.outputs["Generated"], height.inputs[0])
    links.new(height.outputs["Z"], to_unit.inputs["Value"])
    links.new(to_unit.outputs["Result"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], background.inputs[0])
    bpy.context.scene.world = sky


def sun(name, rotation_deg, color, strength, angle_deg=8, specular=1.0):
    data = bpy.data.lights.new(name, "SUN")
    data.energy = strength
    data.color = common.srgb(color)[:3]
    data.angle = math.radians(angle_deg)
    data.specular_factor = specular
    obj = bpy.data.objects.new(name, data)
    obj.rotation_euler = Euler([math.radians(a) for a in rotation_deg])
    bpy.context.collection.objects.link(obj)
    return obj


def ortho_camera(pitch_deg, distance=20.0):
    data = bpy.data.cameras.new("Camera")
    data.type = "ORTHO"
    cam = bpy.data.objects.new("Camera", data)
    pitch = math.radians(pitch_deg)
    cam.location = (0, -distance * math.cos(pitch), distance * math.sin(pitch))
    cam.rotation_euler = Euler((math.pi / 2 - pitch, 0, 0))
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def projected_bounds(cam, obj, rotations):
    scene = bpy.context.scene
    us, vs = [], []
    for rotation in rotations:
        obj.rotation_euler = rotation
        bpy.context.view_layer.update()
        for vertex in obj.data.vertices:
            p = world_to_camera_view(scene, cam, obj.matrix_world @ vertex.co)
            us.append(p.x)
            vs.append(p.y)
    obj.rotation_euler = (0, 0, 0)
    return min(us), max(us), min(vs), max(vs)


def frame_size(ortho_scale, aspect):
    return (ortho_scale * aspect, ortho_scale) if aspect < 1 else (ortho_scale, ortho_scale / aspect)


def ortho_for(width, height, aspect):
    return max(width / aspect, height) if aspect < 1 else max(width, height * aspect)


def fit_bottom_centre(cam, obj, rotations=((0.0, 0.0, 0.0),), probe_scale=10.0):
    scene = bpy.context.scene
    aspect = scene.render.resolution_x / scene.render.resolution_y
    cam.data.ortho_scale = probe_scale
    cam.data.shift_x = 0.0
    cam.data.shift_y = 0.0
    bpy.context.view_layer.update()
    u0, u1, v0, v1 = projected_bounds(cam, obj, rotations)
    probe_w, probe_h = frame_size(probe_scale, aspect)
    need_w = 2 * max(abs(u0 - 0.5), abs(u1 - 0.5)) * probe_w * (1 + 2 * FIT_MARGIN)
    need_h = (v1 - v0) * probe_h * (1 + FIT_MARGIN + FOOT_MARGIN)
    fitted = ortho_for(need_w, need_h, aspect)
    _, fitted_h = frame_size(fitted, aspect)
    cam.data.ortho_scale = fitted
    cam.data.shift_y = ((v0 - 0.5) * probe_h + (0.5 - FOOT_MARGIN) * fitted_h) / fitted
    bpy.context.view_layer.update()


def render_to(path):
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
