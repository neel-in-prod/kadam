"""Write the spoken scripts with Sarvam-105B: python write_scripts.py [language ...] [pose ...]

Saves a draft. A person corrects it before it becomes scripts.json.
"""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor

from common import COUNTS, HERE, OUT, client, load_poses, pick, pick_languages

TONES = ["warm", "calm", "cheerful", "serious"]
TONE_RULE = "Choose one tone per line: warm for getting ready, calm for movement, holding and breathing, cheerful for praise, serious only for safety warnings. Put the tone only in the tone field."
WHO = "You prepare spoken yoga and exercise instructions for people aged 45 to 70 in Indian villages and small towns, who listen while moving. Keep left, right, inhale and exhale exactly as given. Keep the exact meaning of every line. Do not add or drop anything. "

# The request sits in the user turn: with it only in the system prompt, the model answered in English.
LANGUAGES = {
    "en": {
        "ask": "Copy every value word for word and only add a tone:",
        "system": WHO,
        "examples": [("Lift your right hand slowly.",) * 2, ("Stop if your back hurts.",) * 2],
        "wrong_script": r"[^\x00-\x7f]",
    },
    "hi": {
        "ask": "Say every line in simple spoken Hindi (Devanagari script), and add a tone:",
        "system": WHO + "Write simple, polite Hindi as people speak at home, using the -एं/-इए polite form. No English words, no textbook words. ",
        "examples": [
            ("Lift your right hand slowly.", "दाहिना हाथ धीरे-धीरे ऊपर उठाएं।"),
            ("Stop if your back hurts.", "पीठ में दर्द हो तो रुक जाएं।"),
            ("Breathe out, and sit back on your heels.", "सांस छोड़ें, और एड़ियों पर बैठ जाएं।"),
        ],
        "wrong_script": r"[^\u0900-\u097F\s.,!?।\-–]",
    },
    "kn": {
        "ask": "Say every line in everyday spoken Bengaluru Kannada (Kannada script), and add a tone:",
        "system": WHO + "Write Kannada exactly as people in Bengaluru say it aloud at home, with the everyday short forms (ಮಾಡ್ಬೇಡಿ, ಇಟ್ಕೊಳ್ಳಿ, ಬಂದ್ರೆ, ನಿಧಾನಕ್ಕೆ), polite -ಿ forms. Say ಮಂಡಿ for knee. Never use bookish words (no ವಿಶ್ರಾಂತಿ, ಮೊಣಕಾಲು, ಮೇಲ್ಮುಖ, ದೀರ್ಘ, ತಲೆತಿರುಗುವಿಕೆ). ",
        "examples": [
            ("Lift your right hand slowly.", "ಬಲಗೈನ ನಿಧಾನಕ್ಕೆ ಮೇಲೆ ಎತ್ತಿ."),
            ("If your back hurts, stop there.", "ಬೆನ್ನು ನೋವು ಬಂದ್ರೆ, ಅಲ್ಲೇ ನಿಲ್ಲಿಸ್ಬಿಡಿ."),
            ("Breathe out, and sit back on your heels.", "ಉಸಿರು ಬಿಡ್ತಾ, ಹಿಮ್ಮಡಿ ಮೇಲೆ ಕೂತ್ಕೊಳ್ಳಿ."),
        ],
        "wrong_script": r"[^\u0C80-\u0CFF\s.,!?\-–\u200c\u200d]",
    },
    "mr": {
        "ask": "Say every line in simple spoken Marathi (Devanagari script), and add a tone:",
        "system": WHO + "Write simple, polite Marathi as people speak at home, using the polite -ा form (करा, घ्या, ठेवा). Say गुडघा for knee, घोटा for ankle, टाच for heel, मांडी for thigh and कंबर for hips. No Hindi words, no English words, no textbook words. ",
        "examples": [
            ("Lift your right hand slowly.", "उजवा हात हळूहळू वर उचला."),
            ("Stop if your back hurts.", "पाठ दुखली तर थांबा."),
            ("Breathe out, and sit back on your heels.", "श्वास सोडा, आणि टाचांवर बसा."),
        ],
        "wrong_script": r"[^\u0900-\u097F\s.,!?\-–\u200c\u200d]",
    },
    "gu": {
        "ask": "Say every line in simple spoken Gujarati (Gujarati script), and add a tone:",
        "system": WHO + "Write simple, polite Gujarati as people speak at home, using the polite -ો form (કરો, લો, રાખો). Say ઘૂંટણ for knee, ઘૂંટી for ankle, એડી for heel, સાથળ for thigh and થાપા for hips. No Hindi words, no English words, no textbook words. ",
        "examples": [
            ("Lift your right hand slowly.", "જમણો હાથ ધીમે ધીમે ઉપર ઉઠાવો."),
            ("Stop if your back hurts.", "પીઠ દુખે તો અટકી જાઓ."),
            ("Breathe out, and sit back on your heels.", "શ્વાસ છોડો, અને એડી પર બેસો."),
        ],
        "wrong_script": r"[^\u0A80-\u0AFF\s.,!?\-–\u200c\u200d]",
    },
}

sarvam = client()
# Child Pose is drawn elsewhere, so its English comes from scripts.json.
poses = {p: {"lines": [[line["text"]] for line in s["en"]]} for p, s in json.loads((HERE / "scripts.json").read_text()).items()} | load_poses()
languages, names = pick_languages(sys.argv[1:])


def numbered(values):
    return {f"line_{i}": v for i, v in enumerate(values, 1)}


def write(pose, code):
    lang = LANGUAGES[code]
    lines = [line[0] for line in poses[pose]["lines"]]
    english = [line for line in lines if line not in COUNTS["en"]]
    keys = list(numbered(english))
    line = {
        "type": "object",
        "additionalProperties": False,
        "required": ["tone", "text"],
        "properties": {"tone": {"type": "string", "enum": TONES}, "text": {"type": "string"}},
    }
    schema = {"type": "object", "additionalProperties": False, "required": keys, "properties": {k: line for k in keys}}
    example_in = numbered(e for e, _ in lang["examples"])
    example_out = numbered({"tone": t, "text": x} for t, (_, x) in zip(["calm", "serious", "calm"], lang["examples"]))

    def ask(lines):
        return {"role": "user", "content": lang["ask"] + "\n" + json.dumps(lines, ensure_ascii=False)}

    messages = [
        {"role": "system", "content": lang["system"] + TONE_RULE},
        ask(example_in),
        {"role": "assistant", "content": json.dumps(example_out, ensure_ascii=False)},
        ask(numbered(english)),
    ]
    problem = ""
    for attempt in range(5):
        try:
            reply = sarvam.chat.completions_v2(
                model="sarvam-105b",
                temperature=0.15 * attempt,
                max_tokens=8000,
                messages=messages,
                response_format={"type": "json_schema", "json_schema": {"name": "guide", "strict": True, "schema": schema}},
            )
            answer = json.loads(reply.choices[0].message.content)
            script = [answer[k] for k in keys]
        except Exception as error:
            problem = type(error).__name__
            time.sleep(3)
            continue
        bad = [
            i
            for i, (said, asked) in enumerate(zip(script, english), 1)
            if not said["text"].strip() or re.search(lang["wrong_script"], said["text"]) or (code == "en" and said["text"] != asked)
        ]
        if not bad:
            written = iter(script)
            return [{"tone": "count", "text": COUNTS[code][COUNTS["en"].index(x)]} if x in COUNTS["en"] else next(written) for x in lines]
        problem = f"lines {bad} failed the checks"
    raise SystemExit(f"{pose} {code}: {problem}")


jobs = [(pose, code) for pose in pick(poses, names) for code in languages]
draft = {}
with ThreadPoolExecutor(6) as pool:
    for (pose, code), script in zip(jobs, pool.map(lambda job: write(*job), jobs)):
        draft.setdefault(pose, {})[code] = script
(OUT / "scripts-draft.json").write_text(json.dumps(draft, ensure_ascii=False, indent=1))
print("Saved out/scripts-draft.json. Correct it before copying it into scripts.json.")
