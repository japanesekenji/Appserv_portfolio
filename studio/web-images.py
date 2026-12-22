"""Compresses pictures for the site: the renders in ../brand/renders into ../public/renders, and stills of the film into
../public/film (AVIF and WebP, several widths). Needs Pillow 11.3+, NumPy and ffmpeg.

The walls are long, soft gradients, so quality is high and one level of noise is mixed in: low settings turn them into
visible steps.
"""
import io
import os
import subprocess
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
WIDTHS = {
    "wholesaler": [1680, 1120, 720],
    "clinic": [1680, 1120, 720],
    "distributor": [1680, 1120, 720],
    "mark": [1200, 640],
    "banner": [2400, 1600, 1000],
}
# The can has just turned to face the camera. The small one is the picture in the "Watch the film" button.
STILL = 1.4
STILLS = {"wide": ("1920x1080", [1280, 256]), "tall": ("1080x1920", [720])}


def save(image, width, out, quality):
    if width != image.width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    rng = np.random.default_rng(width)
    grain = rng.triangular(-1.6, 0, 1.6, (image.height, image.width, 1))
    image = Image.fromarray(np.clip(np.asarray(image) + grain, 0, 255).round().astype("uint8"))
    avif, webp = quality
    image.save(f"{out}.avif", quality=avif, speed=6, subsampling="4:4:4", max_threads=1)
    image.save(f"{out}.webp", quality=webp, method=4)
    return f"{os.path.relpath(out, ROOT)}: avif {os.path.getsize(out + '.avif') // 1024} KB, webp {os.path.getsize(out + '.webp') // 1024} KB"


def render(job):
    name, width = job
    image = Image.open(f"{ROOT}/brand/renders/appserv-{name}.png").convert("RGB")
    return save(image, width, f"{ROOT}/public/renders/{name}-{width}", (84, 93))


def still(job):
    shape, width = job
    film = f"{ROOT}/brand/film/appserv-film-{STILLS[shape][0]}.mp4"
    frame = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(STILL), "-i", film, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True, check=True)
    return save(Image.open(io.BytesIO(frame.stdout)).convert("RGB"), width, f"{ROOT}/public/film/{shape}-{width}", (70, 84))


def peek():
    """The first moments of the film, up to the still, for the button to play when it is pointed at."""
    out = f"{ROOT}/public/film/peek.mp4"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", f"{ROOT}/brand/film/appserv-film-1920x1080.mp4", "-frames:v", str(round(STILL * 30) + 1), "-an"]
        + ["-vf", "scale=256:144:flags=lanczos", "-c:v", "libx264", "-preset", "veryslow", "-crf", "24", "-pix_fmt", "yuv420p"]
        + ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-movflags", "+faststart", out],
        check=True,
    )
    return f"public/film/peek.mp4: {os.path.getsize(out) // 1024} KB"


if __name__ == "__main__":
    import sys

    want = sys.argv[1:] or ["renders", "film"]
    for name in want:
        os.makedirs(f"{ROOT}/public/{name}", exist_ok=True)
    with ProcessPoolExecutor(4) as pool:
        if "renders" in want:
            print("\n".join(pool.map(render, [(name, width) for name, widths in WIDTHS.items() for width in widths])))
        if "film" in want:
            print("\n".join(pool.map(still, [(shape, width) for shape, (_, widths) in STILLS.items() for width in widths])))
            print(peek())
