# Good Morning Ma

Every morning my mother sends the family a glittery good morning card. And every morning, I don't reply. So I built an agent that makes her one back.

**Try it: https://good-morning-ma-cavon.sprites.app** (no sign-up)

[![CI](https://github.com/TheWeirdDee/good-morning-ma/actions/workflows/ci.yml/badge.svg)](https://github.com/TheWeirdDee/good-morning-ma/actions/workflows/ci.yml)

![A glittery Happy New Year card for Mummy, with roses and fireworks](docs/card.gif)

- It wakes at 06:00 on a Fly.io Sprite, checks the real facts of her day, and paints her a card.
- It pings my phone. I press send myself.
- When she answers with a voice note, it listens. If she needs me, the glitter stops and it tells me to call her.

| Her card | A happy reply | She needs you |
| --- | --- | --- |
| ![Her card on a phone, in the Rose Garden style, with a button to send it to her](docs/screens/card.jpg) | ![The words "She's fine." in gold, above what she said and her voice note](docs/screens/fine.jpg) | ![A plain white screen that says "Call her. She mentioned the hospital." with one black button](docs/screens/call.jpg) |

The last screen is the point of the whole thing. Everything else is as loud as her cards are, so that the quiet one can't be missed.

**On a real morning.** On 1 January 2027 the Sprite woke by itself at 06:00 in Lagos, made a Happy New Year card in ten seconds and messaged my phone. I sent the card to my mother. The run is in [docs/evidence.md](docs/evidence.md#morning-runs).

## Contents

[Try it in a minute](#try-it-in-a-minute) · [How it works](#how-it-works) · [How it listens](#how-it-listens) · [What runs on the Sprite](#what-runs-on-the-sprite) · [The three connectors](#the-three-connectors) · [The six styles](#the-six-styles) · [What was checked](#what-was-checked) · [Run your own](#run-your-own) · [Find your way around the code](#find-your-way-around-the-code) · [Respect and consent](#respect-and-consent) · [Limits](#limits) · [Credits](#credits)

## Try it in a minute

1. Open the [home page](https://good-morning-ma-cavon.sprites.app), type her name and her city, and press **Make her card**. The card plays in about two seconds, and its file was ready to share in 6 to 13 seconds when [timed five times](docs/evidence.md#the-judge-path-five-times).
2. Open **What was checked** under the card to see where each line came from.
3. Follow **Now hear what happens when she replies** and press **Listen for me**. This sends a real recording to Deepgram, live. Then try [the thank-you note](https://good-morning-ma-cavon.sprites.app/reply/sample/a) to see the other ending.

The family pages, with her details, her past cards and her real voice notes, open only with the owner's key. Visitors get everything above.

## How it works

Code decides and the model proposes. The model writes one or two sentences of greeting, and nothing else.

```mermaid
flowchart TD
    wake["06:00 in Lagos: the Sprite wakes"] --> facts["Fetch and check the weather, the result and family birthdays"]
    wake --> greet["Gemini writes a greeting"]
    greet --> checks{"Seven code checks"}
    checks -->|pass| paint["Code draws the card: MP4, GIF and PNG"]
    checks -->|fail twice| fixed["A line from a fixed list"] --> paint
    facts -->|only what passed| paint
    paint --> ping["Pushover messages my phone"]
    ping --> send(["I press send"])
    send --> note["She replies with a voice note"]
    note --> hear["Deepgram hears the words"]
    hear --> decide{"Code decides"}
    decide --> well["Well"]
    decide --> asked["Asked"]
    decide --> unsure["Unsure"]
    decide --> call["Call her"]
```

| Step | Who does it | Where |
| --- | --- | --- |
| Pick the headline: birthday, New Year, new month, Sunday, new week | Code | [card/headline.ts](card/headline.ts) |
| Fetch her weather, last night's result and family birthdays, and check each one | Code | [server/facts](server/facts) |
| Write the greeting | Model, then seven code checks. If it fails twice, a line from [a fixed list](content/greetings.ts) | [server/facts/greeting.ts](server/facts/greeting.ts) |
| Pick a verse she hasn't had lately, and a style that isn't yesterday's | Code | [server/cards/choose.ts](server/cards/choose.ts) |
| Draw the card as a four-second loop | Code. The browser and the Sprite run the same drawing code | [card](card) |
| Read her voice note and choose Well, Asked, Call or Unsure | Deepgram hears, code decides | [server/listen/verdict.ts](server/listen/verdict.ts) |

A fact that fails its check never reaches the card. If the weather source is down, she gets a card without weather, not a guess.

## How it listens

Deepgram's Nova-3 turns her voice note into words. It is given [a short list of words to expect](content/lexicon.ts). Then plain rules, not a model, pick one of four answers:

| Answer | When | What I see |
| --- | --- | --- |
| **Call** | She mentions a worry, says it is urgent, or asks me to call | The glitter stops. A white page with the reason, her words and one button that dials her |
| **Unsure** | The recording is silent or unclear, it isn't in English, or the rules can't place what she said | Her words and her note, and a request to listen myself |
| **Asked** | She asks for something, or names an amount or a day still to come | What she asked for, with the days and amounts picked out |
| **Well** | Something she says is glad, and every other sentence is calm | "She's fine." |

Worry is always checked first, so a thank-you can't hide a hospital. Not hearing a worry is never enough for "She's fine.": the rules are in [server/listen/verdict.ts](server/listen/verdict.ts) and their tests in [tests/listen.test.ts](tests/listen.test.ts).

Confidence is worked out from each word. Deepgram's overall figure said 1.0 for a note it had partly misheard, so [the app takes the mean of the words instead](server/connectors/deepgram.ts).

## What runs on the Sprite

- **The morning wake.** An automation wakes the Sprite at 06:00 Lagos time and lets it sleep again after: [scripts/setup.sh](scripts/setup.sh), [server/jobs/daily.ts](server/jobs/daily.ts).
- **The painting.** 96 frames on a canvas, through ffmpeg to an MP4, a GIF and a PNG: [card/render.ts](card/render.ts).
- **The disk.** People, cards, replies and every check live in SQLite on the Sprite: [server/db/index.ts](server/db/index.ts).
- **The public site.** One Node service behind the Sprite's own URL: [server/main.ts](server/main.ts).
- **A closed door.** The Sprite can reach three fact hosts and its connectors, and nothing else: [scripts/egress-policy.json](scripts/egress-policy.json), [tested from inside](docs/evidence.md#what-the-sprite-can-reach).

## The three connectors

Every call goes through `http://sprite.internal/v1/gateway`, so no Gemini, Deepgram or Pushover API token is ever on the Sprite. Each connector is granted to this Sprite alone, and only for the paths below.

| Connector | Path | What for | Code |
| --- | --- | --- | --- |
| Deepgram | `/v1/listen` | Hears her voice note, with how sure it is of each word | [server/connectors/deepgram.ts](server/connectors/deepgram.ts) |
| Pushover | `/1/messages.json` | "Mummy's card is ready", with a link that opens that one card | [server/connectors/pushover.ts](server/connectors/pushover.ts) |
| Gemini | `/v1beta/models/*` | One or two sentences of greeting | [server/facts/greeting.ts](server/facts/greeting.ts) |

## The six styles

| Rose Garden | Golden Sunrise | Morning Tea |
| --- | --- | --- |
| ![Rose Garden](docs/stills/rose-garden.jpg) | ![Golden Sunrise](docs/stills/golden-sunrise.jpg) | ![Morning Tea](docs/stills/morning-tea.jpg) |
| **Royal Blessing** | **Butterfly Meadow** | **Blue Peace** |
| ![Royal Blessing](docs/stills/royal-blessing.jpg) | ![Butterfly Meadow](docs/stills/butterfly-meadow.jpg) | ![Blue Peace](docs/stills/blue-peace.jpg) |

Sample words, real drawing. Every rose, teacup and dove is drawn by code in [card/art.ts](card/art.ts) and [card/styles](card/styles). No picture is generated or fetched.

## What was checked

[/proof](https://good-morning-ma-cavon.sprites.app/proof) is public and shows failures first. It lists the latest 30 runs with every fact checked, the latest 40 connector calls, the scheduled runs, the network rules in force and the commit the site is running.

[docs/evidence.md](docs/evidence.md) has the timings, the first scheduled morning, and two failures made on purpose: the weather source cut off, and a recording with no words in it.

Every push to `main` is type-checked, linted, tested and built by [CI](.github/workflows/ci.yml).

## Run your own

### On your machine

You need Node 22.12 or later, and ffmpeg on the path.

```bash
git clone https://github.com/TheWeirdDee/good-morning-ma.git
cd good-morning-ma
npm ci
npm run build
npm start
```

Open http://localhost:8080. Cards, weather and sharing all work. The greeting comes from the fixed list, and voice notes can't be heard, because the connectors only exist on a Sprite. To open your own pages, set `OWNER_KEY` in a `.env` file first: see [.env.example](.env.example).

To check a change:

```bash
npm run typecheck
npm run lint
npm test
```

### On a Sprite

You need [flyctl](https://fly.io/docs/flyctl/install/), logged in.

1. Create the Sprite, its 06:00 automation and its network rules:

   ```bash
   scripts/setup.sh your-org your-sprite Africa/Lagos
   ```

2. In the Fly dashboard, connect Gemini, Deepgram and Pushover, and grant each to that Sprite only.
3. Put your Pushover user key in `~/.env` on the Sprite. Setup has already written an owner key and a session secret there.
4. Put your current commit live:

   ```bash
   scripts/deploy.sh your-org your-sprite https://your-sprite-url.sprites.app
   ```

5. Open `/today` with your owner key and add the person you love.

The deploy script opens the package registry to the Sprite only while it installs, closes it again, and stops with an error if the site isn't running your commit.

## Find your way around the code

| Folder | What is in it |
| --- | --- |
| [card](card) | The drawing, shared by the browser and the Sprite |
| [content](content) | Every word: screen text, greetings, verses, and the listener's word lists |
| [server](server) | The site, the morning job, the fact checks, the listener and the connectors |
| [web](web) | The pages, in React |
| [scripts](scripts) | Setup, deploy and the network rules |
| [tests](tests) | Tests for the card, facts, listener, schedule, pages and privacy |
| [docs](docs) | The evidence and the pictures on this page |

## Respect and consent

- The person you send to is someone you love, so the product never jokes about her or the cards.
- It asks you to confirm that she knows you use it to listen to her notes. Without that tick, nothing is sent to be heard.
- Her page, her cards and her notes open only with your key. A card's phone link opens that card and nothing else.
- On the public proof page she is "Person 1".

## Limits

- It never sends for you. You press send.
- It can't see whether you sent the card. It asks you.
- The listener's rules are a list of English words, so they can miss a worry said another way. "She's fine." needs something glad, no worry, and no sentence the rules can't place. The page always shows her words and plays her note. Other languages show a transcript and ask you to listen.
- Deepgram doesn't list Igbo or Nigerian Pidgin.
- Names in most of the world's scripts work on the Sprite, which has the Noto fonts installed. On your own machine that depends on its fonts.
- Facts are as true as their sources. A fact that fails its check is left off.
- A match is only on the card if the club played at home last night, because that is what the free results source gives.
- iPhones can't share a voice note straight into a website. Choose the file, or play the note aloud and record it on the page.
- One Sprite in Virginia on Fly's Free plan.

## Credits

Fonts are under the SIL Open Font License. Weather is by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), football by [TheSportsDB](https://www.thesportsdb.com/), and verses are from the King James Version. Everything is listed in [assets/CREDITS.md](assets/CREDITS.md).
