"""Record scripts.json with Bulbul and check every clip with Saaras: python record.py [language ...] [pose ...]"""
import base64
import difflib
import hashlib
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor

from common import COUNTS, HERE, OUT, client, pick, pick_languages

VOICES = {"en": ("en-IN", "aparna_en_companion"), "hi": ("hi-IN", "roopa_hi_companion"), "kn": ("kn-IN", "suchitra_kn_narration"),
          "mr": ("mr-IN", "ishita_mr_conversational"), "gu": ("gu-IN", "pooja_gu_conversational")}
# Bulbul reads emotion tags aloud, so each tone becomes voice settings instead.
TONES = {
    "warm": {"pace": 0.9, "pitch": 0, "temperature": 0.6},
    "calm": {"pace": 0.85, "pitch": -0.05, "temperature": 0.4},
    "cheerful": {"pace": 1.0, "pitch": 0.08, "temperature": 0.8},
    "serious": {"pace": 0.9, "pitch": -0.05, "temperature": 0.3},
    "count": {"pace": 0.9, "pitch": 0, "temperature": 0.3},
}
GOOD_MATCH = 0.9

sarvam = client()
scripts = json.loads((HERE / "scripts.json").read_text())
AUDIO = OUT / "audio"
AUDIO.mkdir(exist_ok=True)


def plain(text):
    # Saaras may write a count as a digit.
    digit = re.fullmatch(r"\W*(\d+)\W*", text)
    if digit and 1 <= int(digit[1]) <= 10:
        return f"count{int(digit[1])}"
    for words in COUNTS.values():
        if text in words:
            return f"count{words.index(text) + 1}"
    return re.sub(r"[^\w\u0900-\u0D7F]|[\u0901\u0902]", "", text.lower())


def record(job):
    pose, code, number, line = job
    language, speaker = VOICES[code]
    settings = dict(TONES[line["tone"]])
    if code == "kn" and line["tone"] == "calm":
        settings["pace"] = 0.92
    # Every exercise shares one recording of each count.
    wav = AUDIO / (f"count_{code}_{COUNTS[code].index(line['text']) + 1}.wav" if line["tone"] == "count" else f"{pose}_{code}_{number}.wav")
    note = wav.with_suffix(".json")
    key = hashlib.md5(json.dumps([line["text"], speaker, settings]).encode()).hexdigest()
    if note.exists() and (saved := json.loads(note.read_text()))["key"] == key:
        return saved["match"], saved["heard"]

    best = None
    good_tries = 0
    for attempt in range(6):
        try:
            speech = sarvam.text_to_speech.convert(text=line["text"], language_code=language, model="bulbul:v4-flash", speaker=speaker, **settings)
            audio = base64.b64decode(speech.audios[0])
            heard = sarvam.speech_to_text.transcribe(file=("line.wav", audio, "audio/wav"), model="saaras:v4", language_code=language).transcript
        except Exception as error:
            if attempt == 5 and not best:
                raise
            print(f"{wav.stem}: {type(error).__name__}, trying again")
            time.sleep(4 * (attempt + 1))
            continue
        match = difflib.SequenceMatcher(None, plain(line["text"]), plain(heard)).ratio()
        if not best or match > best[0]:
            best = match, heard, audio
        good_tries += 1
        if match >= GOOD_MATCH or good_tries == 3:
            break
    wav.write_bytes(best[2])
    note.write_text(json.dumps({"key": key, "match": best[0], "heard": best[1]}, ensure_ascii=False))
    return best[:2]


languages, names = pick_languages(sys.argv[1:])
jobs = []
for p in pick(scripts, names):
    for code in languages:
        for i, line in enumerate(scripts[p][code], 1):
            if line["tone"] != "count" or line not in [j[3] for j in jobs]:
                jobs.append((p, code, i, line))
with ThreadPoolExecutor(6) as pool:
    results = list(pool.map(record, jobs))
print(f"{len(results)} clips. Listen to any listed below:")
for (pose, code, number, line), (match, heard) in zip(jobs, results):
    if match < GOOD_MATCH:
        print(f"{pose} {code} {number} ({match:.2f})\n  script: {line['text']}\n  heard:  {heard}")
