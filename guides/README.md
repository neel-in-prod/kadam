# Guided moves

This folder makes Kadam's yoga and exercise guides: one animated video each, with a voice in English, Hindi, Kannada, Marathi and Gujarati. It runs on a laptop before release. The app plays them from `public/guides/`.

In the exercises Kadam counts aloud and the number shows in the video. The counts are fixed words in `common.py`, not written by the model.

| Step | File | Sarvam product |
| --- | --- | --- |
| 1. Read a yoga manual | `read_manual.py` | Document AI |
| 2. Write simple, safe English steps, and draw the figure | `poses.js`, `fig.js` | None, done by hand and in code |
| 3. Say the steps in the everyday words of each language, with a tone for each line | `write_scripts.py` | Sarvam-105B |
| 4. Correct the draft | `scripts.json` | None |
| 5. Record each line | `record.py` | Bulbul |
| 6. Transcribe each recording and compare it with the script | `record.py` | Saaras |
| 7. Draw the frames and join them with the English, Hindi and Kannada voices | `render.mjs`, `build.py` | None |
| 8. Give the same pictures a Marathi and a Gujarati voice | `dub.py` | None |

## Run it

Needs Python 3.10 or later, Node 22 or later, Chrome and ffmpeg. Run `npm install` in the project root first. Put `SARVAM_API_KEY=your-key` in the root `.env`, which git ignores.

```
pip install -r guides/requirements.txt
set -a; source .env; set +a

python guides/read_manual.py manual.pdf
python guides/write_scripts.py tada-asana
python guides/record.py tada-asana
node guides/render.mjs tada-asana
python guides/build.py tada-asana
```

To add a language to finished videos, add it to `common.py`, `write_scripts.py` and `record.py`. Then:

```
python guides/write_scripts.py mr gu
python guides/record.py mr gu
python guides/dub.py mr gu
```

`dub.py` starts each line at the moment it starts in the other languages. If a line is too long for its place, it names the line so that you can shorten it.

Leave out the pose name to make all of them. Child Pose was our first test: its drawing came from an earlier script that is not here, so only steps 3 to 6 and 8 work for it. Steps 3 and 5 use Sarvam credits. Everything is saved in `guides/out/`, which git ignores.

## Before anyone follows these

- **The scripts need review.** Sarvam-105B's drafts had mistakes that matter, such as "knee" for "ankle", so we corrected 93 of the 284 Hindi and Kannada lines, and 175 of the 408 Marathi and Gujarati ones. Native speakers have not reviewed them yet.
- **A yoga teacher has not checked the poses, and a physiotherapist has not checked the exercises.** Do not treat them as medical advice.
