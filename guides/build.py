"""Join frames and voices into videos with ffmpeg: python build.py [pose ...]

Every language shares one video, so each line lasts as long as its longest recording.
"""
import math
import shutil
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor

from common import OUT, load_poses, pick

LANGUAGES = {"en": "english", "hi": "hindi", "kn": "kannada"}
FPS = 30
BREATH = 90  # frames
H264 = "-c:v libx264 -crf 18 -preset fast -threads 3 -pix_fmt yuv420p -movflags +faststart".split()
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

    def clip(code, number):
        with wave.open(str(OUT / "audio" / f"{pose}_{code}_{number}.wav")) as w:
            return w.getframerate(), w.readframes(w.getnframes())

    def video(names, path):
        folder = work / path.stem
        folder.mkdir()
        for i, name in enumerate(names):
            (folder / f"{i:05d}.png").symlink_to((frames / f"{name}.png").resolve(strict=True))
        ffmpeg("-framerate", FPS, "-i", folder / "%05d.png", *H264, path)

    lines = poses[pose]["lines"]
    current = lines[0][1]
    shown, lengths = [], []
    for number, (_, *rest) in enumerate(lines, 1):
        steps = rest[0] if rest and number > 1 else None
        hold = 0.6 + (rest[1] if len(rest) > 1 else 0)
        moving = []
        for step in [steps] if isinstance(steps, str) else steps or []:
            key, seconds = step if isinstance(step, list) else (step, 2.4)
            moving += move(current, key, seconds)
            current = key
        longest = max(len(pcm) / 2 / rate for rate, pcm in (clip(code, number) for code in LANGUAGES))
        length = max(math.ceil((longest + hold) * FPS), len(moving) + FPS // 2)
        shown += moving + idle(current, length - len(moving))
        lengths.append(length)
    video(shown, final / "video.mp4")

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
        ffmpeg("-i", track, "-af", "loudnorm=I=-16:TP=-1.5", "-c:a", "aac", "-ar", 48000, "-b:a", "128k", audio)
        ffmpeg("-i", final / "video.mp4", "-i", audio, "-map", "0:v", "-map", "1:a", "-c", "copy", "-movflags", "+faststart", final / f"{language}.mp4")
    return f"{pose}: {len(shown) / FPS:.0f} seconds"


with ThreadPoolExecutor(3) as pool:
    for line in pool.map(build, pick(poses, sys.argv[1:])):
        print(line, flush=True)
