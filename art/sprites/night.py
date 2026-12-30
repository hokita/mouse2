from sprites import stage

MOON = 0xDFE9FF
NIGHT_SKY = 0x1B2A52
MOON_RIM = 0x9FD8FF
POND_BOUNCE = 0x2FA5C8


def moonlit():
    stage.world(NIGHT_SKY, 0.55)
    stage.sun("Moon", (38, 0, -28), MOON, 3.4, angle_deg=6)
    stage.sun("Rim", (-62, 0, 160), MOON_RIM, 2.6)
    stage.sun("Pond", (150, 0, 20), POND_BOUNCE, 0.9)
