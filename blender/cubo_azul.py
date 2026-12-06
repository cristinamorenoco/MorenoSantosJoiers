import bpy, os, math

# Escena vacía
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Plano (suelo)
bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, 0))
plano = bpy.context.active_object
mat_p = bpy.data.materials.new("Suelo")
mat_p.use_nodes = True
mat_p.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
plano.data.materials.append(mat_p)

# Cubo azul apoyado sobre el plano
bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1))
cubo = bpy.context.active_object
cubo.rotation_euler = (0, 0, math.radians(30))
mat_c = bpy.data.materials.new("Azul")
mat_c.use_nodes = True
bsdf = mat_c.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.02, 0.1, 0.8, 1)
bsdf.inputs["Roughness"].default_value = 0.35
cubo.data.materials.append(mat_c)

# Luz
bpy.ops.object.light_add(type='SUN', location=(4, -4, 8))
sol = bpy.context.active_object
sol.data.energy = 3.5
sol.rotation_euler = (math.radians(50), 0, math.radians(150))

# Cielo
world = bpy.data.worlds.new("Mundo")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.6, 0.7, 0.85, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.4
scene.world = world

# Cámara apuntando al cubo
bpy.ops.object.camera_add(location=(7, -7, 5))
cam = bpy.context.active_object
track = cam.constraints.new('TRACK_TO')
track.target = cubo
track.track_axis = 'TRACK_NEGATIVE_Z'
track.up_axis = 'UP_Y'
scene.camera = cam

# Render de prueba: Cycles CPU, pocas muestras
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
out_dir = os.path.dirname(os.path.abspath(__file__))
scene.render.filepath = os.path.join(out_dir, "render_prueba.png")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, "cubo_azul.blend"))
bpy.ops.render.render(write_still=True)
