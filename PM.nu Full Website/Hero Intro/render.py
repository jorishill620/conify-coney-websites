"""Render the intro frame by frame in headless Chrome, then encode with ffmpeg.
Usage: render.py stills T1 T2 ...      -> out/still_<t>.png
       render.py video [fps] [subframes] -> out/pm-nu-hero-intro.mp4/.webm + poster
"""
import sys, base64, subprocess, threading, http.server, socketserver, os, functools, shutil
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Q, directory=HERE)
srv = socketserver.TCPServer(("127.0.0.1", 0), handler); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def save(url, path):
    with open(path, "wb") as f: f.write(base64.b64decode(url.split(",", 1)[1]))

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=metal", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1920, "height": 1080})
    pg.on("console", lambda m: print("console:", m.text) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: print("pageerror:", e))
    pg.goto(f"http://127.0.0.1:{port}/index.html?render=1")
    pg.wait_for_function("window.READY === true", timeout=60000)
    mode = sys.argv[1]
    if mode == "stills":
        for t in map(float, sys.argv[2:]):
            save(pg.evaluate(f"renderFrame({t},{{subframes:4}})"), f"{OUT}/still_{t:.2f}.png"); print("still", t)
    else:
        fps = int(sys.argv[2]) if len(sys.argv) > 2 else 30
        sub = int(sys.argv[3]) if len(sys.argv) > 3 else 8
        dur = pg.evaluate("DURATION"); n = round(dur * fps)
        fr = f"{OUT}/frames"; shutil.rmtree(fr, ignore_errors=True); os.makedirs(fr)
        for i in range(n + 1):
            save(pg.evaluate(f"renderFrame({i/fps},{{subframes:{sub},shutter:{0.5/fps}}})"), f"{fr}/f{i:05d}.png")
            if i % 15 == 0: print(f"frame {i}/{n}", flush=True)
        save(pg.evaluate(f"renderFrame({dur},{{subframes:12,shutter:0}})"), f"{OUT}/poster.png")
        mp4 = f"{OUT}/pm-nu-hero-intro.mp4"
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-framerate", str(fps), "-i", f"{fr}/f%05d.png",
            "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], check=True)
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-framerate", str(fps), "-i", f"{fr}/f%05d.png",
            "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-pix_fmt", "yuv420p", f"{OUT}/pm-nu-hero-intro.webm"], check=True)
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", f"{OUT}/poster.png", "-q:v", "2", f"{OUT}/poster.jpg"], check=True)
        print("done")
    b.close()
