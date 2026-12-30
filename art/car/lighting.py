from sprites import stage

ROAD = 0x2B2636
HORIZON = 0xA8607A
ZENITH = 0x4A3A78


def sunset():
    stage.gradient_world(ROAD, HORIZON, ZENITH, 0.8)
    stage.sun("SunAhead", (-62, 0, 0), 0xFFC27A, 2.0, angle_deg=18, specular=0.3)
    stage.sun("CameraFill", (48, 0, 8), 0xE6D8FF, 1.1, angle_deg=35, specular=0.15)
    stage.sun("RimLeft", (-78, 0, -72), 0xFFD9A0, 3.2, angle_deg=6)
    stage.sun("RimRight", (-78, 0, 72), 0xFFB0C8, 2.6, angle_deg=6)
