# Kadam

**Move a little, your way, every week.**

Kadam is a free activity diary for moms and pops in India's villages and small towns. It is for people who walk, do yoga or play badminton, and find gyms unfamiliar.

Built for the Sarvam Year-End Hackathon, December 2026.

> **Status:** Day 1 is built: one-screen setup in English, Hindi or Kannada, an activity timer, a daily Move Ring, Undo, adding yesterday, and a streak that allows rest days. Data stays on the phone. Voice, groups and videos are planned.

## What it does, and will do

- **Tap to start a timer** for a usual activity, and tap Finish to add the minutes.
- **A Move Ring** adds up short walks through the day. Ten minutes completes it.
- **A streak of active days** leaves room for 3 rest days a week. Any movement counts.
- **A mic** takes everything else, in Hindi or Kannada: "I walked 30 minutes and played badminton."
- **A speaker button** reads the screen aloud.
- **Groups are optional.** Find one nearby or join through an organiser's link.
- **Videos** come from local creators in local languages.

## How it will use Sarvam

| Product | Job |
| --- | --- |
| Saaras (speech to text) | Understands spoken Hindi and Kannada |
| Sarvam-105B (chat) | Turns a sentence into activity entries, which the person confirms |
| Bulbul (text to speech) | Reads screens and confirmations aloud |
| Mayura (translation) | Translates group announcements |

Tapping, streaks and groups are designed to work even when voice is unavailable.

## Plan

| Day | Focus |
| --- | --- |
| 25 Dec | Setup, one-tap logging, weekly streak |
| 26 Dec | Voice and speaker button |
| 27 Dec | Groups and first user tests |
| 28 Dec | Videos, safety, production checks |
| 29 Dec | Full testing, launch, submission |

## Run it

Needs Node 22 or later.

```
npm install
npm run dev
```

Open http://localhost:3000.

| Check | Command |
| --- | --- |
| Streak and date rules | `npm test` |
| Types | `npm run typecheck` |
| Full journeys, using installed Chrome | `npm run test:e2e` |

Hindi and Kannada wording is a draft until native speakers review it.

Icons are from Google's Material Symbols (Apache License 2.0).
