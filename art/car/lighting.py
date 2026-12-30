from sprites import stage


def sunset():
    stage.world(0x6b4a7a, 0.55)
    stage.sun("SunAhead", (-58, 0, 0), 0xffd08a, 2.6)
    stage.sun("SkyFill", (42, 0, 18), 0xf0c8ff, 1.5, angle_deg=30)
    stage.sun("Overhead", (0, 0, 0), 0xfff3e0, 0.5, angle_deg=40)
