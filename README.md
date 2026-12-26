# Kadam

**Move a little, your way, every week.**

Kadam is a free activity diary for moms and pops in India's villages and small towns. It is for people who walk, do yoga or play badminton, and find gyms unfamiliar.

Built for the Sarvam Year-End Hackathon, December 2026.

> **Status:** Day 1 is built: one-screen setup in English, Hindi or Kannada, an activity timer, a daily Move Ring, Undo, adding yesterday, and a streak that allows rest days. Entries stay on the phone. **You can also talk to Kadam** in all three languages: it adds what you did, starts the timer and answers questions, on screen and aloud. The code that makes the guided yoga videos and voices is in [`guides/`](guides/), but the app does not play them yet. Groups are planned.

## What it does, and will do

- **Tap to start a timer** for a usual activity, and tap Finish to add the minutes. Pause any time.
- **A Move Ring** adds up short walks through the day. You choose the daily minutes that complete it.
- **A streak of active days** leaves room for 3 rest days a week. Any movement counts.
- **Talk to Kadam** in English, Hindi or Kannada. "I walked 30 minutes and played badminton" adds both. "I am going for a walk" starts the timer, and "I am doing yoga for 10 minutes" counts down. "How much did I do this week?" gets an answer.
- **Kadam replies aloud,** says exactly what it added, and takes "no, 20 minutes" as a correction.
- **Groups are optional.** Find one nearby or join through an organiser's link.
- **Learn** guides people through 5 gentle moves, with drawings and a voice in English, Hindi or Kannada.

## How it uses Sarvam

**Working now, in the app** ([`lib/sarvam.ts`](lib/sarvam.ts)):

| Product | Job |
| --- | --- |
| Saaras (speech to text) | Turns speech in English, Hindi or Kannada into text |
| Sarvam-105B (chat) | Works out what the person meant. Kadam's own code does the sums and picks the reply, so the AI can't invent numbers or health advice |
| Bulbul (text to speech) | Speaks the replies |

**Working now, in [`guides/`](guides/):** code that makes the guided yoga videos.

| Product | Job |
| --- | --- |
| Document AI | Reads the yoga manual we start from |
| Sarvam-105B (chat) | Writes the scripts in Hindi and Kannada from our English steps |
| Bulbul (text to speech) | Speaks the guides in English, Hindi and Kannada |
| Saaras (speech to text) | Checks that each recording says what the script says |

**Planned, inside the app:**

| Product | Job |
| --- | --- |
| Mayura (translation) | Translates group announcements |

Tapping, streaks and groups are designed to work even when voice is unavailable.

## Plan

| Day | Focus |
| --- | --- |
| 25 Dec | Setup, activity timer, Move Ring, streak |
| 26 Dec | Talking to Kadam |
| 27 Dec | Groups and first user tests |
| 28 Dec | Guided moves, safety, production checks |
| 29 Dec | Full testing, launch, submission |

## Run it

Needs Node 22 or later.

```
npm install
npm run dev
```

Open http://localhost:3000. To use the mic, put your [Sarvam](https://dashboard.sarvam.ai) key in `.env.local` as `SARVAM_API_KEY=...`. Everything else works without it. There are no usage limits yet, so don't host it publicly with your key.

| Check | Command |
| --- | --- |
| Streak and date rules | `npm test` |
| Understanding 76 sentences (uses Sarvam credits) | `npm run test:voice` |
| Types | `npm run typecheck` |
| Full journeys, using installed Chrome | `npm run test:e2e` |

Hindi and Kannada wording is a draft until native speakers review it.

Icons are from Google's Material Symbols (Apache License 2.0).
