"""Join frames and voices into videos with ffmpeg: python build.py [pose ...]

Every language shares one video, so each line lasts as long as its longest recording.
"""
import math
import shutil
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor

from common import COUNTS, OUT, load_poses, pick

LANGUAGES = {"en": "english", "hi": "hindi", "kn": "kannada"}
FPS = 30
BREATH = 90  # frames
H264 = "-c:v libx264 -crf 22 -preset veryslow -tune animation -threads 3 -pix_fmt yuv420p -movflags +faststart".split()
poses = load_poses()


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def build(pose):
    frames = OUT / "frames" / pose
    work = OUT / "work" / pose
    final = OUT / "videos" / pose
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir(parents=True)
    final.mkdir(parents=True, exist_ok=True)

    def idle(key, count):
        breaths = max(1, round(count / BREATH))
        steps = [round(i * breaths * BREATH / count) % BREATH for i in range(count)]
        return [f"idle_{key}_{min(s, BREATH - s)}" for s in steps]

    def move(start, end, seconds=2.4):
        count = round(seconds * FPS)
        return [] if start == end else [f"{start}_{end}_{count}_{i}" for i in range(count)]

    lines = poses[pose]["lines"]
    counts = {i: COUNTS["en"].index(line[0]) + 1 for i, line in enumerate(lines, 1) if line[0] in COUNTS["en"]}

    def clip(code, number):
        name = f"count_{code}_{counts[number]}" if number in counts else f"{pose}_{code}_{number}"
        with wave.open(str(OUT / "audio" / f"{name}.wav")) as w:
            return w.getframerate(), w.readframes(w.getnframes())

    def video(names, path, shown_counts=()):
        folder = work / path.stem
        folder.mkdir()
        for i, name in enumerate(names):
            (folder / f"{i:05d}.png").symlink_to((frames / f"{name}.png").resolve(strict=True))
        overlays, last = [], "0:v"
        for i, (_, first, end) in enumerate(shown_counts, 1):
            overlays.append(f"[{last}][{i}:v]overlay=enable='between(n,{first},{end - 1})'[v{i}]")
            last = f"v{i}"
        pictures = [a for n, *_ in shown_counts for a in ("-i", OUT / "frames" / "count" / f"{n}.png")]
        drawn = ["-filter_complex", ";".join(overlays), "-map", f"[{last}]"] if overlays else []
        ffmpeg("-framerate", FPS, "-i", folder / "%05d.png", *pictures, *drawn, *H264, path)

    current = lines[0][1]
    shown, lengths, shown_counts = [], [], []
    for number, (_, *rest) in enumerate(lines, 1):
        steps = rest[0] if rest and number > 1 else None
        hold = 0.6 + (rest[1] if len(rest) > 1 else 0)
        moving = []
        for step in [steps] if isinstance(steps, str) else steps or []:
            key, seconds = step if isinstance(step, list) else (step, 2.4)
            moving += move(current, key, seconds)
            current = key
        longest = max(len(pcm) / 2 / rate for rate, pcm in (clip(code, number) for code in LANGUAGES))
        # Counts follow each other without a wait, so the movement keeps its rhythm.
        length = max(math.ceil((longest + hold) * FPS), len(moving) + (5 if number in counts else FPS // 2))
        if number in counts:
            shown_counts.append((counts[number], len(shown), len(shown) + length))
        shown += moving + idle(current, length - len(moving))
        lengths.append(length)
    video(shown, final / "video.mp4", shown_counts)

    loop = poses[pose]["loop"]
    video([f for a, b in zip(loop, loop[1:]) if a != b for f in idle(a, BREATH) + move(a, b)], final / "loop.mp4")

    for code, language in LANGUAGES.items():
        track = work / f"{language}.wav"
        with wave.open(str(track), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(clip(code, 1)[0])
            for number, length in enumerate(lengths, 1):
                rate, pcm = clip(code, number)
                w.writeframes(pcm + b"\0" * (round(length / FPS * rate) * 2 - len(pcm)))
        audio = final / f"{language}.m4a"
        ffmpeg("-i", track, "-af", "loudnorm=I=-16:TP=-1.5", "-c:a", "aac", "-ar", 24000, "-b:a", "64k", audio)
        ffmpeg("-i", final / "video.mp4", "-i", audio, "-map", "0:v", "-map", "1:a", "-c", "copy", "-movflags", "+faststart", final / f"{language}.mp4")
    return f"{pose}: {len(shown) / FPS:.0f} seconds"


with ThreadPoolExecutor(3) as pool:
    for line in pool.map(build, pick(poses, sys.argv[1:])):
        print(line, flush=True)
