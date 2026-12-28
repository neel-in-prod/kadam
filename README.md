# Kadam

![Three Kadam screens side by side: a group chat with translated messages, the home screen with a 5-day streak, and an exercise in progress](docs/screenshots/cover.png)

**Move a little, your way, every week.**

Kadam is a free activity diary for moms and pops in India's villages and small towns. It is for people who walk, do yoga or play badminton, and find gyms unfamiliar.

Built for the Sarvam Year-End Hackathon, December 2026.
https://kadam-weld.vercel.app

> **Status:** The personal app is built: one-screen setup in English, Hindi, Kannada, Marathi or Gujarati, an activity timer, a daily Move Ring with your own goal, Undo, adding yesterday, and a streak of complete rings that allows rest days. Entries stay on the phone. **You can talk to Kadam** in all five languages: it adds what you did, starts the timer, answers questions and opens guided videos. **Explore** has 21 guided yoga and exercise videos. **Community** has groups with a chat that everyone reads in their own language, a search that suggests places as you type, and a leaderboard ranked by streak.

## Watch the demo

[![Watch the product demo: Kadam replying to a walk added by voice, with a play button](docs/screenshots/demo-video.png)](https://github.com/neel-in-prod/kadam/releases/download/demo-video/kadam-product-demo-5min.mp4)

[Watch the demo video](https://github.com/neel-in-prod/kadam/releases/download/demo-video/kadam-product-demo-5min.mp4) (MP4, 4 min 54 s, 35 MB) · [Captions](https://github.com/neel-in-prod/kadam/releases/download/demo-video/kadam-product-demo-5min.srt)

It follows Savitri from setup to an 11-day streak: a walk, talking to Kadam, a guided exercise, joining a group and the leaderboard. The screens and Kadam's replies are real. The people and past days are sample data, and waiting times are shortened.

## See the app

[Your first day](#your-first-day) · [The home screen](#the-home-screen) · [A walk](#a-walk) · [Talking to Kadam](#talking-to-kadam) · [Guided videos](#guided-videos) · [Groups](#groups) · [Five languages](#five-languages)

These are real screens from the app. Savitri and the group members are made-up users with sample entries.

### Your first day

Setup is one screen, with no account or password. You choose your language, activities and daily minutes. After that, one tap starts an activity, with a 3, 2, 1, Go to get ready.

![Three steps. 1, set up once: language, name and activities. 2, tap and go: a walk timer at 12:34 with 1,306 steps, Pause and Finish. 3, see it count: the home screen shows 20 of 30 minutes](docs/screenshots/first-day.png)

### The home screen

Everything for the day is here. Large text and large buttons make it easier to read and tap.

![The home screen with ten numbered labels, explained in the table below](docs/screenshots/home-tour.png)

| | Part | What it's for |
| --- | --- | --- |
| 1 | **Streak** | Counts the days you completed your Move Ring. Completing it 4 days a week keeps the streak going |
| 2 | **Move Ring** | Shows today's minutes against the daily minutes you chose |
| 3 | **Your week** | A pair of footprints marks each day you completed the ring |
| 4 | **Speak** | Tap it and say what you did, or ask for something. The example changes, so you find new things to ask |
| 5 | **Added today** | Shows what you've done, with Undo for mistakes |
| 6 | **Tap to start** | Counts 3, 2, 1, Go, then starts a timer for that activity |
| 7 | **Your last activities** | Lists the last three, with steps and pace for a walk |
| 8 | **Forgot to add yesterday?** | Adds something you did the day before, with its minutes |
| 9 | **Community** | Opens your groups, and public ones within 20 km that you can join |
| 10 | **Explore** | Opens the guided yoga and exercise videos |

### A walk

Start a walk and keep Kadam open. It counts your steps, then shows your steps, minutes and pace.

![Three screens. 1, walk: the timer shows 12:34 and 1,306 steps. 2, see how it went: 2,080 steps, 20 minutes, 104 steps a minute. 3, look back: the last three activities on the home screen](docs/screenshots/walk.png)

### Talking to Kadam

Tap the yellow button, speak, and tap again when you're done. Kadam shows what it heard, says what it did, and offers Undo. [See what you can say](https://claude.ai/artifact/6H85TjBvvkqE6tvp9RouTP), in all five languages.

![Three screens. 1, tap and speak: the button says Listening. 2, it writes it down: "I've added 20 minutes of walking. 10 minutes more will complete today's ring." 3, or ask for help: asking for a knee exercise opens Seated Knee Extensions](docs/screenshots/voice.png)

### Guided videos

Choose Yoga or Exercise in Explore, then follow along. A voice explains each step and counts with you.

![Three steps. 1, pick one from the Exercise list. 2, do it along: the video counts 4, with Pause, Start again and Finish. 3, done: 1 minute of exercise is added, making 21 of 30](docs/screenshots/guided.png)

### Groups

Nobody needs a group, but company helps. Find one in Community or create your own. In the chat below, Ramesh wrote in Hindi and Meena in Kannada, and Savitri reads both in English.

![Three screens. 1, find a group: the Community page with your groups, and public groups near you with their distance. 2, move together: a request to join, and each member's minutes today. 3, chat together: two messages marked Translated, each with See original](docs/screenshots/community.png)

Public groups are shown only within 20 km. Share your rough location, or type the first letters of your area and tap it in the list, and choose a group's meeting place the same way. **Find** looks further, for villages and landmarks. The leaderboard then ranks everyone in your groups by streak.

![Three screens. 1, look nearby: a button to show groups near me, or a search. 2, meet somewhere: typing "Jaya" lists matching places with their states. 3, keep it up: a leaderboard where Ramesh is first with 9 days, and Meena and you share second with 5](docs/screenshots/nearby.png)

### Five languages

The whole app, its voice and its videos work in Hindi, English, Kannada, Marathi and Gujarati. You choose one at setup and can switch later from **Change**.

![The same home screen in Hindi, English, Kannada, Marathi and Gujarati](docs/screenshots/languages.png)

## What it does, and will do

- **Tap to start a timer** for a usual activity, and tap Finish to add the minutes. Pause any time.
- **A walk counts your steps** while Kadam is open, and shows your steps and pace at the end. Home lists your last three activities.
- **Share a finished activity** as a picture in your language, to your WhatsApp status or a friend. Kadam draws it on your phone and doesn't upload it.
- **A Move Ring** adds up short walks through the day. You choose the daily minutes that complete it, up to 300.
- **A streak of complete rings** leaves room for 3 rest days a week. A day counts once its minutes reach your goal.
- **Talk to Kadam** in English, Hindi, Kannada, Marathi or Gujarati. "I walked 30 minutes and played badminton" adds both. "I am going for a walk" starts the timer, and "I am doing yoga for 10 minutes" counts down from 10. Both begin with 3, 2, 1, Go. "How much did I do this week?" gets an answer.
- **Kadam replies aloud,** says exactly what it added, and takes "no, 20 minutes" as a correction.
- **Groups are optional.** Create one, ask to join a public one within 20 km, or open a link from its admin, who accepts each person. Members see each other's minutes for today.
- **A chat for every language.** Type or speak a message, and each person reads it in the language they use Kadam in. The original is one tap away.
- **A leaderboard** ranks everyone in your groups by their current streak. Equal streaks share a place, and nobody is shown as last.
- **Explore** has 15 yoga poses and 6 gentle exercises for older people, each an animated video with a voice in English, Hindi, Kannada, Marathi or Gujarati. Finishing one adds its minutes to your day.
- **Ask for a guided video.** "Let us do Surya Namaskar now" opens it, and it plays when you tap Start. "Show some exercise for my knees" opens a suggestion from a fixed list. The mic button suggests a new one to try every few seconds. If you mention pain, Kadam tells you to rest and see a doctor instead.

## How it uses Sarvam

**Working now, in the app** ([`lib/sarvam.ts`](lib/sarvam.ts)):

| Product | Job |
| --- | --- |
| Saaras (speech to text) | Turns speech in English, Hindi, Kannada, Marathi or Gujarati into text |
| Sarvam-105B (chat) | Works out what the person meant. Kadam's own code does the sums and picks the reply, so the AI can't invent numbers or health advice |
| Bulbul (text to speech) | Speaks the replies |
| Mayura (translation) | Translates group messages into each reader's language |

**Working now, in [`guides/`](guides/):** code that made the guided videos in Explore.

| Product | Job |
| --- | --- |
| Document AI | Read the yoga manual we started from |
| Sarvam-105B (chat) | Drafted the Hindi, Kannada, Marathi and Gujarati scripts from our English steps. We corrected the drafts |
| Bulbul (text to speech) | Speaks the videos in all five languages |
| Saaras (speech to text) | Checked that each recording says what the script says |

Tapping and streaks work on the phone alone, and groups are designed to work even when voice is unavailable.

## Plan

| Day | Focus |
| --- | --- |
| 25 Dec | Setup, activity timer, Move Ring, streak |
| 26 Dec | Talking to Kadam, guided videos |
| 27 Dec | Groups with a translated chat, first user tests |
| 28 Dec | Safety, production checks |
| 29 Dec | Full testing, launch, submission |

## Run it

Needs Node 22 or later.

```
npm install
npm run dev
```

Open http://localhost:3000. To use the mic, put your [Sarvam](https://dashboard.sarvam.ai) key in `.env.local` as `SARVAM_API_KEY=...`. Everything else works without it, except translation. Places come from [OpenStreetMap](https://www.openstreetmap.org/copyright), and some of their names from [Wikidata](https://www.wikidata.org). The list that suggests places while you type, `data/places.tsv.gz`, is made from both by `scripts/places.py` and is under OpenStreetMap's [ODbL licence](https://opendatacommons.org/licenses/odbl/). Groups are kept in a test database in `.data`. To use [Neon](https://neon.com) instead, set `DATABASE_URL` and run `npm run db:setup` once. Talking to Kadam is limited to 200 questions and 200 spoken replies a day, to protect your Sarvam credits; set `VOICE_PER_DAY` to change that.

| Check | Command |
| --- | --- |
| Streak and date rules | `npm test` |
| Understanding 366 sentences, including every example on the mic (uses Sarvam credits) | `npm run test:voice` |
| Types | `npm run typecheck` |
| Full journeys, using installed Chrome | `npm run test:e2e` |

Hindi, Kannada, Marathi and Gujarati wording is a draft until native speakers review it. A yoga teacher and a physiotherapist have not checked the guided videos yet.

Icons are from Google's Material Symbols (Apache License 2.0).
