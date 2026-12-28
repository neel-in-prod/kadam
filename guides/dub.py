"""Give the finished videos a voice in another language: python dub.py language ... [pose ...]

The pictures stay the same, compressed a little more so that every video fits in Vercel's 100 MB upload limit. Every language in a video starts each line at the same moment, so those moments are found
by listening for the pauses that the first three languages share. Record the lines first, with record.py.
"""
import array
import json
import re
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor

from common import COUNTS, HERE, OUT, pick, pick_languages

VIDEOS = HERE.parent / "public" / "guides"
# The yoga scripts are named in Sanskrit, and the app's folders in English. The exercises have the same name in both.
FOLDERS = {
    "tada-asana": "mountain-pose", "bala-asana": "child-pose", "pavana-mukta-asana": "wind-releasing-pose",
    "shava-asana": "corpse-pose", "vajra-asana": "diamond-pose", "siddha-asana": "accomplished-pose",
    "vira-asana": "hero-pose", "simha-asana": "lion-pose", "trikona-asana": "triangle-pose",
    "ardha-chandra-asana": "half-moon-pose", "hasta-pada-angusta-asana": "hand-to-big-toe-pose",
    "matsya-asana": "fish-pose", "garuda-asana": "eagle-pose", "nataraja-asana": "king-of-the-dance-pose",
    "surya-namaskar": "sun-salutation",
}
ORIGINALS = ["en", "hi", "kn"]
GAP = 0.2  # seconds between one line and the next
QUIET = 330  # of 32768, about -40 dB
H264 = "-c:v libx264 -crf 28 -preset veryslow -tune animation -threads 3 -pix_fmt yuv420p".split()

scripts = json.loads((HERE / "scripts.json").read_text())


def ffmpeg(*args, loglevel="error"):
    return subprocess.run(["ffmpeg", "-hide_banner", "-v", loglevel, "-y", *map(str, args)], capture_output=True, text=True, check=True).stderr


def moments(folder, lines):
    """When each line starts, and when the video ends."""
    pauses = []
    for code in ORIGINALS:
        log = ffmpeg("-i", folder / f"{code}.mp4", "-af", "silencedetect=n=-45dB:d=0.25", "-f", "null", "-", loglevel="info")
        pauses.append([float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)])
    shared = [t for t in pauses[0] if all(any(abs(t - u) < 0.08 for u in other) for other in pauses[1:])]
    if len(shared) != lines:
        raise SystemExit(f"{folder.name}: found {len(shared)} moments for {lines} lines")
    return [0.0, *shared]


def spoken(path):
    """The clip without the silence around it."""
    with wave.open(str(path)) as w:
        rate, pcm = w.getframerate(), array.array("h", w.readframes(w.getnframes()))
    loud = [i for i, x in enumerate(pcm) if abs(x) > QUIET]
    return rate, pcm[max(0, loud[0] - rate // 50) : loud[-1] + rate // 10]


def shrink(pose):
    picture = OUT / "work" / f"{pose}_small.mp4"
    if not picture.exists():
        part = picture.with_suffix(".part.mp4")
        ffmpeg("-i", VIDEOS / FOLDERS.get(pose, pose) / "en.mp4", "-an", *H264, part)
        part.rename(picture)


def dub(job):
    pose, code = job
    folder = VIDEOS / FOLDERS.get(pose, pose)
    lines = scripts[pose][code]
    starts = moments(folder, len(lines))
    track, late = None, []
    for i, line in enumerate(lines):
        name = f"count_{code}_{COUNTS[code].index(line['text']) + 1}" if line["tone"] == "count" else f"{pose}_{code}_{i + 1}"
        rate, pcm = spoken(OUT / "audio" / f"{name}.wav")
        track = track or array.array("h", bytes(2 * round(starts[-1] * rate)))
        room = starts[i + 1] - starts[i] - GAP
        if len(pcm) / rate > room:
            late.append(f"{pose} {code} {i + 1}: {len(pcm) / rate:.2f}s for {room:.2f}s  {line['text']}")
            continue
        at = round(starts[i] * rate)
        track[at : at + len(pcm)] = pcm
    if late:
        return late
    work = OUT / "work" / f"{pose}_{code}.wav"
    with wave.open(str(work), "wb") as w:
        w.setparams((1, 2, rate, 0, "NONE", ""))
        w.writeframes(track.tobytes())
    ffmpeg("-i", OUT / "work" / f"{pose}_small.mp4", "-i", work, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5",
           "-c:a", "aac", "-ar", 24000, "-b:a", "48k", "-movflags", "+faststart", folder / f"{code}.mp4")
    return []


languages, names = pick_languages(sys.argv[1:])
if set(languages) & set(ORIGINALS):
    raise SystemExit(f"Name the new languages. {', '.join(ORIGINALS)} come from build.py.")
poses = pick(scripts, names)
jobs = [(p, code) for p in poses for code in languages]
(OUT / "work").mkdir(exist_ok=True)
with ThreadPoolExecutor(3) as pool:
    list(pool.map(shrink, poses))
with ThreadPoolExecutor(6) as pool:
    late = [line for lines in pool.map(dub, jobs) for line in lines]
print(f"{len(jobs)} videos." + (" These lines don't fit, so their videos were not made. Shorten them:" if late else ""), *late, sep="\n")
