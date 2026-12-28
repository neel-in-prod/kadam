import json
import os
import subprocess
from pathlib import Path

from sarvamai import SarvamAI

HERE = Path(__file__).parent
OUT = HERE / "out"
OUT.mkdir(exist_ok=True)


def client():
    return SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"])


def load_poses():
    """Read poses.js, which also draws the figure, so the steps live in one place."""
    js = "const s=require('fs').readFileSync(process.argv[1],'utf8');console.log(JSON.stringify(new Function(s+';return POSES')()))"
    run = subprocess.run(["node", "-e", js, str(HERE / "poses.js")], capture_output=True, text=True, check=True)
    return json.loads(run.stdout)


# "One." to "Ten." in poses.js. They are said as these exact words, and build.py shows the number.
COUNTS = {
    "en": "One. Two. Three. Four. Five. Six. Seven. Eight. Nine. Ten.".split(),
    "hi": "एक। दो। तीन। चार। पांच। छह। सात। आठ। नौ। दस।".split(),
    "kn": "ಒಂದು. ಎರಡು. ಮೂರು. ನಾಲ್ಕು. ಐದು. ಆರು. ಏಳು. ಎಂಟು. ಒಂಬತ್ತು. ಹತ್ತು.".split(),
    "mr": "एक. दोन. तीन. चार. पाच. सहा. सात. आठ. नऊ. दहा.".split(),
    "gu": "એક. બે. ત્રણ. ચાર. પાંચ. છ. સાત. આઠ. નવ. દસ.".split(),
}


def pick_languages(names):
    """Splits the command line into languages, or all of them, and poses."""
    return [n for n in names if n in COUNTS] or list(COUNTS), [n for n in names if n not in COUNTS]


def pick(poses, names):
    """The poses named on the command line, or all of them."""
    unknown = [n for n in names if n not in poses]
    if unknown:
        raise SystemExit(f"Unknown pose: {', '.join(unknown)}. Choose from: {', '.join(poses)}")
    return names or list(poses)
