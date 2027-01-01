from sprites import stage

WATER_DEEP = 0x1E7FA6
WATER_HAZE = 0x6FD0E2
WATER_SKY = 0xD3F6FF
SUN = 0xFFF6DF
RIM = 0x9EEBFF
BOUNCE = 0xF2DDA0


def daylight():
    stage.gradient_world(BOUNCE, WATER_HAZE, WATER_SKY, 0.9)
    stage.sun("Sun", (28, 0, -24), SUN, 3.4, angle_deg=10)
    stage.sun("Rim", (-58, 0, 150), RIM, 2.2)
    stage.sun("Bounce", (160, 0, 10), BOUNCE, 0.6, specular=0.2)
