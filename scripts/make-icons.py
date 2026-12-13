"""Draws the launcher icons and the splash mark: one bell strike and its decaying tail.

Run from the project root: python3 scripts/make-icons.py (standard library only).
"""
import math
import struct
import zlib

BRONZE = (0xA2, 0x7B, 0x4C)
GROUND = (0x14, 0x11, 0x0C)
WHITE = (255, 255, 255)
SS = 3  # supersampling per axis


def inside(x, y):
    """The mark in a 1x1 square, kept within the adaptive icon's safe centre circle."""
    left, right, top, base = 0.33, 0.72, 0.31, 0.67
    if not top <= y <= base + 0.0095:
        return False
    if left <= x <= left + 0.035:
        return True
    if left <= x <= right:
        t = (x - left) / (right - left)
        curve = base - (base - top) * math.exp(-3.6 * t) * (1 - t)
        slope = (base - top) * math.exp(-3.6 * t) * (3.6 * (1 - t) + 1) / (right - left)
        return abs(y - curve) <= 0.0095 * math.hypot(1, slope)
    return False


def draw(path, size, ink, ground=None):
    rows = []
    for j in range(size):
        row = bytearray([0])
        for i in range(size):
            hits = sum(
                inside((i + (a + 0.5) / SS) / size, (j + (b + 0.5) / SS) / size) for a in range(SS) for b in range(SS)
            )
            cover = hits / SS**2
            if ground:
                row += bytes(round(g + (c - g) * cover) for c, g in zip(ink, ground))
            else:
                row += bytes((*ink, round(255 * cover)))
        rows.append(bytes(row))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", size, size, 8, 2 if ground else 6, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header))
        f.write(chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))


images = "assets/images/"
draw(images + "icon.png", 1024, BRONZE, GROUND)
draw(images + "android-icon-foreground.png", 1024, BRONZE)
draw(images + "android-icon-monochrome.png", 1024, WHITE)
draw(images + "splash-icon.png", 512, BRONZE)
draw(images + "favicon.png", 48, BRONZE, GROUND)
