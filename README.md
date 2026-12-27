# Kadam

![Three Kadam screens side by side: guided yoga videos, the home screen with a 5-day streak, and an exercise in progress](docs/screenshots/cover.png)

**Move a little, your way, every week.**

Kadam is a free activity diary for moms and pops in India's villages and small towns. It is for people who walk, do yoga or play badminton, and find gyms unfamiliar.

Built for the Sarvam Year-End Hackathon, December 2026.

> **Status:** The personal app is built: one-screen setup in English, Hindi or Kannada, an activity timer, a daily Move Ring, Undo, adding yesterday, and a streak that allows rest days. Entries stay on the phone. **You can talk to Kadam** in all three languages: it adds what you did, starts the timer, answers questions and opens guided videos. **Explore** has 21 guided yoga and exercise videos. Groups are planned.

## See the app

[Your first day](#your-first-day) · [The home screen](#the-home-screen) · [Talking to Kadam](#talking-to-kadam) · [Guided videos](#guided-videos) · [Three languages](#three-languages)

These are real screens from the app. Savitri is a made-up user with sample entries.

### Your first day

Setup is one screen, with no account or password. After that, one tap starts an activity, with a 3, 2, 1, Go to get ready.

![Three steps. 1, set up once: language, name and activities. 2, tap and go: a walk timer at 12:34 with Pause and Finish. 3, see it count: the home screen shows 20 of 30 minutes](docs/screenshots/first-day.png)

### The home screen

Everything for the day is here. Large text and large buttons make it easier to read and tap.

![The home screen with eight numbered labels, explained in the table below](docs/screenshots/home-tour.png)

| | Part | What it's for |
| --- | --- | --- |
| 1 | **Streak** | Counts your active days. Up to 3 rest days a week don't break it |
| 2 | **Move Ring** | Shows today's minutes against the daily minutes you chose |
| 3 | **Your week** | A pair of footprints marks each day you moved |
| 4 | **Speak** | Tap it and say what you did, or ask for something |
| 5 | **Added today** | Shows what you've done, with Undo for mistakes |
| 6 | **Tap to start** | Counts 3, 2, 1, Go, then starts a timer for that activity |
| 7 | **Forgot to add yesterday?** | Adds something you did the day before |
| 8 | **Explore** | Opens the guided yoga and exercise videos |

### Talking to Kadam

Tap the yellow button, speak, and tap again when you're done. Kadam shows what it heard, says what it did, and offers Undo.

![Three screens. 1, tap and speak: the button says Listening. 2, it writes it down: "I've added 20 minutes of walking. 10 minutes more will complete today's ring." 3, or ask for help: asking for a knee exercise opens Seated Knee Extensions](docs/screenshots/voice.png)

### Guided videos

Choose Yoga or Exercise in Explore, then follow along. A voice explains each step and counts with you.

![Three steps. 1, pick one from the Exercise list. 2, do it along: the video counts 4, with Pause, Start again and Finish. 3, done: 1 minute of exercise is added, making 21 of 30](docs/screenshots/guided.png)

### Three languages

The whole app, its voice and its videos work in Hindi, English and Kannada. You choose one at setup and can switch later from **Change**.

![The same home screen in Hindi, English and Kannada](docs/screenshots/languages.png)

## What it does, and will do

- **Tap to start a timer** for a usual activity, and tap Finish to add the minutes. Pause any time.
- **A Move Ring** adds up short walks through the day. You choose the daily minutes that complete it.
- **A streak of active days** leaves room for 3 rest days a week. Any movement counts.
- **Talk to Kadam** in English, Hindi or Kannada. "I walked 30 minutes and played badminton" adds both. "I am going for a walk" starts the timer, and "I am doing yoga for 10 minutes" counts down from 10. Both begin with 3, 2, 1, Go. "How much did I do this week?" gets an answer.
- **Kadam replies aloud,** says exactly what it added, and takes "no, 20 minutes" as a correction.
- **Groups are optional** (planned). Find one nearby or join through an organiser's link.
- **Explore** has 15 yoga poses and 6 gentle exercises for older people, each an animated video with a voice in English, Hindi or Kannada. Finishing one adds its minutes to your day.
- **Ask for a guided video.** "Let us do Surya Namaskar now" opens it, and it plays when you tap Start. "Tell me an exercise for my knees" opens a suggestion from a fixed list. If you mention pain, Kadam tells you to rest and see a doctor instead.

## How it uses Sarvam

**Working now, in the app** ([`lib/sarvam.ts`](lib/sarvam.ts)):

| Product | Job |
| --- | --- |
| Saaras (speech to text) | Turns speech in English, Hindi or Kannada into text |
| Sarvam-105B (chat) | Works out what the person meant. Kadam's own code does the sums and picks the reply, so the AI can't invent numbers or health advice |
| Bulbul (text to speech) | Speaks the replies |

**Working now, in [`guides/`](guides/):** code that made the guided videos in Explore.

| Product | Job |
| --- | --- |
| Document AI | Read the yoga manual we started from |
| Sarvam-105B (chat) | Drafted the Hindi and Kannada scripts from our English steps. We corrected the drafts |
| Bulbul (text to speech) | Speaks the videos in English, Hindi and Kannada |
| Saaras (speech to text) | Checked that each recording says what the script says |

**Planned, inside the app:**

| Product | Job |
| --- | --- |
| Mayura (translation) | Translates group announcements |

Tapping, streaks and groups are designed to work even when voice is unavailable.

## Plan

| Day | Focus |
| --- | --- |
| 25 Dec | Setup, activity timer, Move Ring, streak |
| 26 Dec | Talking to Kadam, guided videos |
| 27 Dec | Groups and first user tests |
| 28 Dec | Safety, production checks |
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
| Understanding 109 sentences (uses Sarvam credits) | `npm run test:voice` |
| Types | `npm run typecheck` |
| Full journeys, using installed Chrome | `npm run test:e2e` |

Hindi and Kannada wording is a draft until native speakers review it. A yoga teacher and a physiotherapist have not checked the guided videos yet.

Icons are from Google's Material Symbols (Apache License 2.0).
