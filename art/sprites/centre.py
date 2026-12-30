import bpy
from bpy_extras.object_utils import world_to_camera_view

from sprites import stage


def mesh_points(obj):
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data = evaluated.to_mesh()
    points = [obj.matrix_world @ v.co for v in data.vertices]
    evaluated.to_mesh_clear()
    return points


def fit_centre(cam, points, margin=0.03):
    scene = bpy.context.scene
    cam.data.ortho_scale = 10.0
    cam.data.shift_x = cam.data.shift_y = 0.0
    bpy.context.view_layer.update()
    projected = [world_to_camera_view(scene, cam, p) for p in points]
    us, vs = [p.x for p in projected], [p.y for p in projected]
    aspect = scene.render.resolution_x / scene.render.resolution_y
    width, height = stage.frame_size(10.0, aspect)
    need_w = (max(us) - min(us)) * width * (1 + 2 * margin)
    need_h = (max(vs) - min(vs)) * height * (1 + 2 * margin)
    fitted = stage.ortho_for(need_w, need_h, aspect)
    cam.data.ortho_scale = fitted
    cam.data.shift_x = ((min(us) + max(us)) / 2 - 0.5) * width / fitted
    cam.data.shift_y = ((min(vs) + max(vs)) / 2 - 0.5) * height / fitted
    bpy.context.view_layer.update()
