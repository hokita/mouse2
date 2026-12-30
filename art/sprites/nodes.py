import bpy
import common


def shade(color, amount):
    r, g, b = (color >> 16) & 255, (color >> 8) & 255, color & 255
    target = 255 if amount > 0 else 0

    def toward(c):
        return round(c + (target - c) * abs(amount))

    return (toward(r) << 16) | (toward(g) << 8) | toward(b)


def socket(sockets, identifier):
    return next(s for s in sockets if s.identifier == identifier)


def mix_rgb(tree, factor, a, b, blend="MIX"):
    node = tree.nodes.new("ShaderNodeMix")
    node.data_type = "RGBA"
    node.blend_type = blend
    if isinstance(factor, float):
        socket(node.inputs, "Factor_Float").default_value = factor
    else:
        tree.links.new(factor, socket(node.inputs, "Factor_Float"))
    for ident, value in (("A_Color", a), ("B_Color", b)):
        target = socket(node.inputs, ident)
        if isinstance(value, tuple):
            target.default_value = value
        else:
            tree.links.new(value, target)
    return socket(node.outputs, "Result_Color")


def map_range(tree, value, low, high):
    node = tree.nodes.new("ShaderNodeMapRange")
    node.clamp = True
    node.inputs["From Min"].default_value = low
    node.inputs["From Max"].default_value = high
    tree.links.new(value, node.inputs["Value"])
    return node.outputs["Result"]


def ramp(tree, value, stops, interpolation="EASE"):
    node = tree.nodes.new("ShaderNodeValToRGB")
    node.color_ramp.interpolation = interpolation
    elements = node.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (position, color) in zip(elements, stops):
        element.position = position
        element.color = color
    tree.links.new(value, node.inputs["Fac"])
    return node.outputs["Color"]


def position(tree):
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], split.inputs[0])
    return split.outputs


def waterline(tree, color, heights, tint):
    wet = tree.nodes.new("ShaderNodeValue")
    wet.name = "Wet"
    wet.outputs[0].default_value = 0.0
    depth = map_range(tree, position(tree)["Z"], *heights)
    scaled = tree.nodes.new("ShaderNodeMath")
    scaled.operation = "MULTIPLY"
    tree.links.new(depth, scaled.inputs[0])
    tree.links.new(wet.outputs[0], scaled.inputs[1])
    return mix_rgb(tree, scaled.outputs[0], color, common.srgb(tint))


def set_wet(amount):
    for mat in bpy.data.materials:
        if mat.node_tree and "Wet" in mat.node_tree.nodes:
            mat.node_tree.nodes["Wet"].outputs[0].default_value = amount
