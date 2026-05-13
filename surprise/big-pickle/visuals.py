"""terminal visual feast — fire, plasma, particles, donut"""

import math
import os
import shutil
import sys
import time
from colorsys import hsv_to_rgb, hls_to_rgb
from random import random, randint, uniform

os.environ["TERM"] = "xterm-256color"


def clear():
    sys.stdout.write("\x1b[2J\x1b[H")


def rgb(r, g, b):
    return f"\x1b[38;2;{int(r)};{int(g)};{int(b)}m"


def bg_rgb(r, g, b):
    return f"\x1b[48;2;{int(r)};{int(g)};{int(b)}m"


RESET = "\x1b[0m"
HIDE = "\x1b[?25l"
SHOW = "\x1b[?25h"


def hsv(h, s, v):
    r, g, b = hsv_to_rgb(h, s, v)
    return rgb(int(r * 255), int(g * 255), int(b * 255))


def lerp(a, b, t):
    return a + (b - a) * t


class Fire:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.pixels = [[0] * w for _ in range(h)]
        self.palette = self._make_palette()

    def _make_palette(self):
        pal = []
        for i in range(256):
            if i < 32:
                r, g, b = 0, 0, 0
            elif i < 96:
                t = (i - 32) / 63
                r, g, b = int(lerp(0, 255, t)), 0, 0
            elif i < 160:
                t = (i - 96) / 63
                r, g, b = 255, int(lerp(0, 255, t)), 0
            elif i < 224:
                t = (i - 160) / 63
                r, g, b = 255, 255, int(lerp(0, 255, t))
            else:
                r, g, b = 255, 255, 255
            pal.append((r, g, b))
        return pal

    def step(self):
        w, h = self.w, self.h
        for x in range(w):
            for y in range(h - 1, 0, -1):
                v = (
                    self.pixels[y - 1][(x - 1) % w]
                    + self.pixels[y - 1][x]
                    + self.pixels[y - 1][(x + 1) % w]
                    + self.pixels[y][x]
                    + self.pixels[y - 1][(x - 2) % w]
                ) // 5
                self.pixels[y][x] = max(0, v - 1)
        for x in range(w):
            self.pixels[0][x] = min(
                255, int(random() * 200 + 55) if random() > 0.5 else 0
            )

    def draw(self):
        out = []
        for y in range(self.h - 1, -1, -1):
            row = []
            for x in range(self.w):
                idx = self.pixels[y][x]
                r, g, b = self.palette[idx]
                row.append(bg_rgb(r, g, b) + " ")
            out.append("".join(row) + RESET)
        return "\n".join(out)


class Plasma:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.t = 0

    def step(self):
        self.t += 0.03

    def draw(self):
        out = []
        t = self.t
        for y in range(self.h):
            row = []
            for x in range(self.w):
                v1 = math.sin(x / 8 + t)
                v2 = math.sin(y / 6 + t * 0.7)
                v3 = math.sin((x + y) / 10 + t * 0.5)
                v4 = math.sin(math.sqrt(x * x + y * y) / 6 + t)
                val = v1 + v2 + v3 + v4
                hue = val / 4
                r, g, b = hsv_to_rgb(hue % 1, 0.9, 1)
                row.append(
                    bg_rgb(int(r * 255), int(g * 255), int(b * 255)) + " "
                )
            out.append("".join(row) + RESET)
        return "\n".join(out)


class Particles:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.pts = []
        self.t = 0
        for _ in range(100):
            self.pts.append(
                {
                    "x": random() * w,
                    "y": random() * h,
                    "vx": uniform(-1, 1),
                    "vy": uniform(-1, 1),
                    "hue": random(),
                    "phase": random() * math.pi * 2,
                }
            )

    def step(self):
        self.t += 0.02
        cx, cy = self.w / 2, self.h / 2
        for p in self.pts:
            dx, dy = p["x"] - cx, p["y"] - cy
            dist = math.sqrt(dx * dx + dy * dy) + 0.1
            pull = 0.005
            p["vx"] -= dx * pull
            p["vy"] -= dy * pull
            p["vx"] += math.sin(self.t + p["phase"]) * 0.03
            p["vy"] += math.cos(self.t * 0.7 + p["phase"]) * 0.03
            p["vx"] *= 0.98
            p["vy"] *= 0.98
            p["x"] += p["vx"]
            p["y"] += p["vy"]

    def draw(self):
        canvas = [[" "] * self.w for _ in range(self.h)]
        colors = [[(0, 0, 0)] * self.w for _ in range(self.h)]
        for p in self.pts:
            x, y = int(p["x"]), int(p["y"])
            if 0 <= x < self.w and 0 <= y < self.h:
                h = p["hue"] + self.t * 0.05
                r, g, b = hsv_to_rgb(h % 1, 1, 1)
                colors[y][x] = (
                    min(255, int(r * 255)),
                    min(255, int(g * 255)),
                    min(255, int(b * 255)),
                )
                canvas[y][x] = "@"
        out = []
        for y in range(self.h):
            row = []
            for x in range(self.w):
                r, g, b = colors[y][x]
                if canvas[y][x] == "@":
                    row.append(rgb(r, g, b) + "@")
                else:
                    row.append(" ")
            out.append("".join(row) + RESET)
        return "\n".join(out)


class Donut:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.A = 0
        self.B = 0

    def step(self):
        self.A += 0.04
        self.B += 0.02

    def draw(self):
        w, h = self.w, self.h
        A, B = self.A, self.B
        c = [[" "] * w for _ in range(h)]
        z = [[0] * w for _ in range(h)]
        lum = [[0] * w for _ in range(h)]

        sinA, cosA = math.sin(A), math.cos(A)
        sinB, cosB = math.sin(B), math.cos(B)

        for theta in range(0, 628, 4):
            t = theta / 100
            cost, sint = math.cos(t), math.sin(t)
            for phi in range(0, 628, 2):
                p = phi / 100
                cosphi, sinphi = math.cos(p), math.sin(p)
                h_val = cost + 2
                D = 1 / (sinphi * h_val * sinA + sint * cosA + 5)
                tx = sinphi * h_val * cosA - sint * sinA
                xp = int(w / 2 + 30 * D * (cosphi * h_val * cosB - tx * sinB))
                yp = int(h / 2 + 15 * D * (cosphi * h_val * sinB + tx * cosB))
                if 0 <= xp < w and 0 <= yp < h:
                    if D > z[yp][xp]:
                        z[yp][xp] = D
                        L = (
                            cosphi * cost * sinB
                            - cosphi * sint * sinA * cosB
                            + sinphi * cosA * cosB
                            + sint * sinA * sinB
                            - cost * cosA * sinB
                            - sinphi * sinA * cosB
                            + cosphi * sint * cosA
                            + sinphi * sinA
                        )
                        lum[yp][xp] = L

        out = []
        for y in range(h):
            row = []
            for x in range(w):
                if c[y][x] != " ":
                    L = lum[y][x]
                    hue = (L * 0.5 + 0.5) % 1
                    r, g, b = hsv_to_rgb(hue, 0.8, min(1, max(0, L * 0.7 + 0.3)))
                    row.append(rgb(int(r * 255), int(g * 255), int(b * 255)) + "@")
                else:
                    row.append(" ")
            out.append("".join(row) + RESET)
        return "\n".join(out)


F = 0
SCENES = ["fire", "plasma", "particles", "donut"]
TITLES = ["FIRE", "PLASMA", "PARTICLES", "3D TORUS"]

FRAMES_PER_SCENE = 120


def main():
    cols, rows = shutil.get_terminal_size()
    w, h = cols, rows - 2

    scenes = [
        Fire(min(w, 80), min(h, 30)),
        Plasma(min(w, 80), min(h, 30)),
        Particles(min(w, 80), min(h, 30)),
        Donut(min(w, 60), min(h, 24)),
    ]

    scene_idx = 0
    frame = 0

    sys.stdout.write(HIDE)
    try:
        while True:
            scene = scenes[scene_idx]
            t = 0
            for _ in range(FRAMES_PER_SCENE):
                cols, rows = shutil.get_terminal_size()
                w, h = cols, rows - 2

                scene.step()
                art = scene.draw()

                title_line = (
                    hsv(frame / 600 % 1, 1, 1)
                    + f" ═══  TASTE BENCH  ═══  [{TITLES[scene_idx]}]  ═══  q to quit "
                    + RESET
                )
                out = title_line + "\n" + art
                lines = out.split("\n")
                out_str = "\n".join(lines[: rows])
                sys.stdout.write("\x1b[H" + out_str)
                sys.stdout.flush()
                time.sleep(0.033)
                frame += 1

            scene_idx = (scene_idx + 1) % len(scenes)
            frame += 1
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write(SHOW + "\x1b[2J\x1b[H")
        sys.stdout.write(bg_rgb(0, 0, 0) + " " + RESET + "\n")


if __name__ == "__main__":
    main()
