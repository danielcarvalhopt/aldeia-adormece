"""Combine timestamped mobile screencasts and captions. Usage: python mix.py <role-id> [...]."""

import base64
import json
import math
import os
import re
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent.resolve()
ROOT = HERE.parents[2]
CAPTURES = Path(os.environ.get("CARD_TEST_DIR") or ROOT / "tmp/cards-show").resolve()
OUT = Path(os.environ.get("CARD_VIDEO_DIR") or ROOT / "output/video/cartas").resolve()
MUSIC = ROOT / "public/assets/banda-sonora.mp3"
FPS = 30
SLOTS = [(510, 94), (978, 94)]
W, H = 428, 926


def sequence(folder, name, frames, duration):
    # Quantize only once against the same origin for both screens. Keep the
    # last frame in each output interval, letting ffmpeg hold it until a change.
    by_frame = {
        max(0, round(stamp * FPS)): filename
        for stamp, filename in frames
        if stamp < duration
    }
    if not by_frame:
        raise ValueError(f"No recorded frames: {name}")
    by_frame.setdefault(0, by_frame[min(by_frame)])
    ticks = sorted(by_frame)
    lines = ["ffconcat version 1.0"]
    for tick, nxt in zip(ticks, ticks[1:] + [math.ceil(duration * FPS) + 2]):
        lines += [
            f"file {by_frame[tick]}",
            f"option framerate {FPS}",
            f"duration {(nxt - tick) / FPS:.8f}",
        ]
    lines += [f"file {by_frame[ticks[-1]]}", f"option framerate {FPS}"]
    (folder / (name + ".ffconcat")).write_text("\n".join(lines) + "\n")


def panels(page, folder, data, duration):
    page.goto((HERE / "layout.html").as_uri(), wait_until="load")
    page.evaluate(
        "d => setup(d)", {k: data[k] for k in ["people", "id", "role", "shots"]}
    )
    session = page.context.new_cdp_session(page)
    session.send(
        "Emulation.setDefaultBackgroundColorOverride",
        {"color": {"r": 0, "g": 0, "b": 0, "a": 0}},
    )

    def capture(name, width, height):
        frame = session.send(
            "Page.captureScreenshot",
            {
                "format": "png",
                "optimizeForSpeed": True,
                "clip": {"x": 0, "y": 0, "width": width, "height": height, "scale": 1},
            },
        )
        (folder / name).write_bytes(base64.b64decode(frame["data"]))

    events, shots = data["events"], data["shots"]
    scenes = []
    for i, (key, title, copy) in enumerate(shots):
        stamp = events[key] - events["start"]
        if scenes and stamp < scenes[-1][0]:
            raise ValueError(f"Caption out of order: {key}")
        page.evaluate(
            "s => slide(s)", {"n": i, "max": len(shots), "head": title, "copy": copy}
        )
        file = f"panel{i}.png"
        capture(file, 1440, 1080)
        scenes.append((stamp, file))
    sequence(folder, "panels", scenes, duration)
    page.evaluate(
        "document.querySelector('main').remove();document.querySelector('#hit').style.display='block';"
    )
    capture("tap.png", 64, 64)
    session.detach()


def render(page, role_id):
    start_time = time.monotonic()
    if not re.fullmatch(r"[a-z0-9-]+", role_id):
        raise ValueError("Invalid card id")
    folder = CAPTURES / role_id
    data = json.loads((folder / "timing.json").read_text())
    assert data["id"] == role_id
    events = data["events"]
    start, stop = events["start"], events["end"]
    duration = stop - start
    assert duration > 0
    out = OUT / (role_id + ".mp4")
    out.parent.mkdir(parents=True, exist_ok=True)
    for i, stamp_list in enumerate(data["frames"]):
        sequence(
            folder,
            "phone" + str(i),
            [(ts - start, f"{i}-{j + 1}.png") for j, ts in enumerate(stamp_list)],
            duration,
        )
    panels(page, folder, data, duration)
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-loglevel",
        "error",
        "-y",
        "-filter_complex_threads",
        "3",
    ]
    for name in ["phone0", "phone1", "panels"]:
        cmd += ["-threads", "2", "-f", "concat", "-safe", "0", "-i", name + ".ffconcat"]
    cmd += ["-i", "tap.png", "-ss", "2", "-i", str(MUSIC)]
    filters = [f"color=c=0x142431:s=1440x1080:r={FPS}:d={duration + 0.25}[c0]"]
    # Resize only the frames that changed. The 30 Hz master stream fixes the output cadence.
    for i, (x, y) in enumerate(SLOTS):
        filters += [
            f"[{i}:v]scale={W}:{H}:flags=lanczos,setsar=1,format=yuv420p[s{i}]",
            f"[c{i}][s{i}]overlay={x}:{y}[c{i + 1}]",
        ]
    filters += ["[2:v]format=yuva420p[layer]", "[c2][layer]overlay=0:0[bg0]"]
    taps = sorted(
        (ts - start, left + round(x * W / 390), top + round(y * H / 844))
        for (left, top), buttons in zip(SLOTS, data.get("taps", []))
        for ts, x, y in buttons
        if start <= ts < stop
    )
    if taps:
        filters += [
            "[3:v]format=yuva420p,split="
            + str(len(taps))
            + "".join(f"[t{i}]" for i in range(len(taps)))
        ]
    for i, (when, x, y) in enumerate(taps):
        # Point at the control while it is still visible. The next view can
        # replace it in a single frame after pointerdown.
        filters += [
            f"[bg{i}][t{i}]overlay={x - 32}:{y - 32}:enable='between(t,{when - 0.24:.3f},{when:.3f})'[bg{i + 1}]"
        ]
    filters += [
        f"[bg{len(taps)}]fade=t=out:st={max(duration - 0.45, 0)}:d=0.45[video]",
        f"[4:a]atrim=duration={duration},asetpts=PTS-STARTPTS,volume=1.1,afade=t=in:st=0:d=1,afade=t=out:st={max(duration - 2, 0)}:d=2[audio]",
    ]
    cmd += [
        "-filter_complex",
        ";".join(filters),
        "-map",
        "[video]",
        "-map",
        "[audio]",
        "-t",
        str(duration),
        "-c:v",
        "libx264",
        "-threads",
        "7",
        "-preset",
        "veryfast",
        "-crf",
        "16",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "112k",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=A Aldeia Adormece · " + data["role"],
        "-metadata",
        "comment=Adaptação digital independente. Coordenação e grafismo do jogo original por André do Estaminé. Banda sonora de João Neves. Créditos artísticos em CREDITOS.md.",
        str(out.resolve()),
    ]
    subprocess.run(cmd, check=True, cwd=folder)
    print(
        f"{out} · {duration:.2f} s, {out.stat().st_size / 1e6:.2f} MB · render {time.monotonic() - start_time:.2f} s",
        flush=True,
    )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python mix.py role-id [role-id ...]")
    chrome = os.environ.get("CHROME_PATH") or os.environ.get("QA_CHROME")
    with sync_playwright() as auto:
        browser = auto.chromium.launch(executable_path=chrome)
        page = browser.new_page(
            viewport={"width": 1440, "height": 1080}, device_scale_factor=1
        )
        for arg in sys.argv[1:]:
            render(page, arg)
        browser.close()
