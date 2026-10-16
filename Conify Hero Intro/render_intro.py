"""Render a 3D intro of the Conify logo on navy.

The logo is extruded into depth by stacking perspective-warped copies of its
alpha mask (one per depth step). The yellow dot is a separate stack so it can
pop forward and settle back into the 'o'.

Usage:
  python render_intro.py stills <out_dir>     # keyframe PNGs + contact sheet
  python render_intro.py video <out_dir>      # MP4 (H.264) + WebM (VP9) + poster
"""
import math
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image

SRC = "/Users/joris/Desktop/Conify & Coney/Logo's/Conify/Logo White.png"

W, H = 1920, 1080
FPS = 30
DUR = 6.0
NF = int(round(DUR * FPS))

BG = np.array([0x21, 0x2C, 0x56], np.float32) / 255  # Conify navy
FACE_BASE = np.array([0.975, 0.98, 0.995], np.float32)  # off-white; sheen lifts it to #fff
SIDE_DARK = np.array([0x3A, 0x48, 0x78], np.float32) / 255
SIDE_LIGHT = np.array([0xB8, 0xC4, 0xE0], np.float32) / 255
YEL = np.array([0xFC, 0xC0, 0x0A], np.float32) / 255  # Conify yellow
YEL_SIDE_DARK = np.array([0x9C, 0x74, 0x00], np.float32) / 255

# Source is upscaled 2x for crisper edges after perspective warps.
SW, SH = 845 * 2, 317 * 2
CX, CY = SW / 2, SH / 2
D_BODY, N_BODY = 110.0, 70   # extrusion depth (logo units) and layer count
D_DOT, N_DOT = 70.0, 16
F = 1538.0                   # focal length: logo is ~1000 px wide at rest
OX, OY = W / 2, H / 2
Z_REST = 2600.0
Z_FAR = 9000.0

K = np.array([[F, 0, OX], [0, F, OY], [0, 0, 1]], np.float64)
TR = np.array([[1, 0, -CX], [0, 1, -CY], [0, 0, 1]], np.float64)

_masks = None


def load_masks():
    global _masks
    if _masks is None:
        rgba = np.asarray(Image.open(SRC).convert("RGBA")).astype(np.float32) / 255
        a = rgba[..., 3]
        r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
        yellow = np.clip((np.minimum(r, g) - b) / 0.6, 0, 1)
        body = a * (1 - yellow)
        dot = a * yellow

        def up(m):
            m = cv2.resize(m, (m.shape[1] * 2, m.shape[0] * 2), interpolation=cv2.INTER_CUBIC)
            return np.clip(m, 0, 1).astype(np.float32)

        _masks = (up(body), up(dot))
    return _masks


# ---------- easing & timeline helpers ----------

def clamp01(x):
    return min(max(x, 0.0), 1.0)


def seg(t, t0, t1, fn=lambda x: x):
    return fn(clamp01((t - t0) / (t1 - t0)))


def lerp(a, b, p):
    return a + (b - a) * p


def ease_out_cubic(x):
    return 1 - (1 - x) ** 3


def ease_in_out_cubic(x):
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out_back(x, c1=1.70158):
    c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def rot(rx, ry, rz):
    ax, ay, az = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def state(t):
    """Object pose and dot depth at time t (seconds)."""
    p_pos = seg(t, 0.0, 2.4, ease_out_cubic)     # sweep in from bottom-right
    p_z = seg(t, 0.0, 2.2, ease_out_back)        # punch in with a small overshoot
    z = lerp(Z_FAR, Z_REST, p_z)
    tx = lerp(3200, 0, p_pos)
    ty = lerp(1400, 0, p_pos)
    rx = lerp(50, 0, p_pos)
    ry = lerp(-160, 0, p_pos)
    rz = lerp(-30, 0, p_pos)

    ry += 360 * seg(t, 2.9, 4.6, ease_in_out_cubic)  # full turn to show depth

    wob = 0.0
    if t > 4.6:
        fade = 1 - seg(t, 4.6, 6.0, ease_in_out_cubic)
        wob = math.sin(2 * math.pi * (t - 4.6) / 2.4) * fade
    rx += 2.5 * wob
    ry += 2.0 * wob

    dot_w = lerp(520, 60, seg(t, 0.5, 2.3, ease_out_back))  # yolk pops out, then settles
    sheen_amp = seg(t, 4.3, 4.5) * (1 - seg(t, 5.6, 5.8))
    sheen_x = lerp(-400, W + 400, seg(t, 4.4, 5.8))
    return dict(tx=tx, ty=ty, z=z, rx=rx, ry=ry, rz=rz, dot_w=dot_w,
                sheen_amp=sheen_amp, sheen_x=sheen_x)


# ---------- rendering ----------

def warp_layer(src, Hm):
    """Warp a source alpha into its screen ROI. Returns (x0, y0, x1, y1, alpha) or None."""
    hs, ws = src.shape
    corners = np.float64([[0, 0], [ws, 0], [ws, hs], [0, hs]]).reshape(-1, 1, 2)
    pc = cv2.perspectiveTransform(corners, Hm).reshape(-1, 2)
    x0 = max(int(math.floor(pc[:, 0].min())), 0)
    x1 = min(int(math.ceil(pc[:, 0].max())) + 1, W)
    y0 = max(int(math.floor(pc[:, 1].min())), 0)
    y1 = min(int(math.ceil(pc[:, 1].max())) + 1, H)
    if x1 <= x0 or y1 <= y0:
        return None
    M = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]], np.float64) @ Hm
    a = cv2.warpPerspective(src, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderValue=0)
    if a.max() < 1e-3:
        return None
    return x0, y0, x1, y1, a


def build_layers(t):
    st = state(t)
    R = rot(st["rx"], st["ry"], st["rz"])
    C = np.array([st["tx"], st["ty"], st["z"]], np.float64)
    layers = []
    for kind, n, depth, base in (("body", N_BODY, D_BODY, 0.0), ("dot", N_DOT, D_DOT, st["dot_w"])):
        for k in range(n):
            w = base + depth * k / (n - 1)
            t_w = C - w * R[:, 2]          # local -z points toward the camera
            Hm = K @ np.column_stack([R[:, 0], R[:, 1], t_w]) @ TR
            layers.append((t_w[2], kind, k, n, w / (D_BODY if kind == "body" else D_DOT), Hm))
    layers.sort(key=lambda L: -L[0])       # far first (painter's order)
    return layers, st


def render_frame(t):
    body_mask, dot_mask = load_masks()
    canvas = np.empty((H, W, 3), np.float32)
    canvas[:] = BG
    layers, st = build_layers(t)
    for _, kind, k, n, depth_frac, Hm in layers:
        src = body_mask if kind == "body" else dot_mask
        out = warp_layer(src, Hm)
        if out is None:
            continue
        x0, y0, x1, y1, a = out
        is_face = k == 0 or k == n - 1
        if kind == "body":
            if is_face:
                if st["sheen_amp"] > 0:
                    # Light sweep: lifts the off-white face toward pure white as it passes.
                    xs = np.arange(x0, x1, dtype=np.float32)
                    s = np.exp(-(((xs - st["sheen_x"]) / 260.0) ** 2)) * st["sheen_amp"]
                    s = s[None, :, None]
                    col = FACE_BASE + (1 - FACE_BASE) * s
                else:
                    col = FACE_BASE
            else:
                col = SIDE_DARK + (SIDE_LIGHT - SIDE_DARK) * depth_frac
        else:
            if is_face:
                col = YEL
            else:
                col = YEL_SIDE_DARK + (YEL - YEL_SIDE_DARK) * depth_frac
        al = a[..., None]
        region = canvas[y0:y1, x0:x1]
        region *= (1 - al)
        region += al * col
    return canvas


def render_bytes(i):
    canvas = render_frame(i / FPS)
    return (np.clip(canvas, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def save_png(t, path):
    canvas = render_frame(t)
    Image.fromarray((np.clip(canvas, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)


def main():
    mode, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)

    if mode == "stills":
        times = [0.2, 0.8, 1.4, 2.0, 2.6, 3.2, 3.7, 4.2, 4.5, 5.0, 5.5, 6.0]
        paths = []
        for t in times:
            p = os.path.join(out_dir, f"still_{t:0.1f}.png")
            save_png(t, p)
            paths.append(p)
        sheet = Image.new("RGB", (4 * 480, 3 * 270), (0, 0, 0))
        for idx, p in enumerate(paths):
            im = Image.open(p).resize((480, 270), Image.LANCZOS)
            sheet.paste(im, ((idx % 4) * 480, (idx // 4) * 270))
        sheet.save(os.path.join(out_dir, "contact_sheet.png"))
        print("stills done")
        return

    if mode == "video":
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        mp4 = os.path.join(out_dir, "conify-hero-intro.mp4")
        webm = os.path.join(out_dir, "conify-hero-intro.webm")
        poster = os.path.join(out_dir, "conify-hero-intro-poster.png")
        base = [ff, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
        enc_mp4 = base + ["-c:v", "libx264", "-preset", "slow", "-crf", "18",
                          "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]
        # Pipe frames once into MP4; WebM is transcoded from the MP4 afterwards.
        proc = subprocess.Popen(enc_mp4, stdin=subprocess.PIPE)
        with Pool(os.cpu_count()) as pool:
            for buf in pool.imap(render_bytes, range(NF), chunksize=2):
                proc.stdin.write(buf)
        proc.stdin.close()
        proc.wait()
        subprocess.run([ff, "-y", "-loglevel", "error", "-i", mp4, "-c:v", "libvpx-vp9",
                        "-b:v", "0", "-crf", "34", "-pix_fmt", "yuv420p", "-an", webm], check=True)
        save_png(DUR, poster)
        print("video done", mp4, webm, poster)
        return

    raise SystemExit("mode must be stills or video")


if __name__ == "__main__":
    main()
