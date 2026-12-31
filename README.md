# Good Morning Ma

Every morning my mother sends the family a glittery good morning card. And every morning, I don't reply. So I built an agent that makes her one back.

**Try it: https://good-morning-ma-cavon.sprites.app**

![A glittery Happy New Year card for Mummy, with roses and fireworks](docs/card.gif)

- It wakes at 06:00 on a Fly.io Sprite, checks the real facts of her day, and paints her a card.
- It pings my phone. I press send myself.
- When she answers with a voice note, it listens. If she needs me, the glitter stops and it tells me to call her.

## Try it in a minute

1. Open the [home page](https://good-morning-ma-cavon.sprites.app), type her name and her city, and press **Make her card**. No sign-up. The card plays in about two seconds and its file is usually ready to share within twenty ([timed five times](docs/evidence.md#the-judge-path-five-times)).
2. Open **What was checked** under the card to see where each line came from.
3. Follow **Now hear what happens when she replies** and press **Listen for me**.

## How it works

Code decides and the model proposes. The model writes one or two sentences of greeting, and nothing else.

| Step | Who does it | Where |
| --- | --- | --- |
| Pick the headline: birthday, New Year, new month, Sunday, new week | Code | [card/headline.ts](card/headline.ts) |
| Fetch her weather, last night's result and family birthdays, and check each one | Code | [server/facts](server/facts) |
| Write the greeting | Model, then seven code checks. If it fails twice, a line from [a fixed list](content/greetings.ts) | [server/facts/greeting.ts](server/facts/greeting.ts) |
| Pick a verse she hasn't had lately, and a style that isn't yesterday's | Code | [server/cards/choose.ts](server/cards/choose.ts) |
| Draw the card as a four-second loop | Code. The browser and the Sprite run the same drawing code | [card](card) |
| Read her voice note and choose Well, Asked, Call or Unsure | Deepgram hears, code decides | [server/listen/verdict.ts](server/listen/verdict.ts) |

A fact that fails its check never reaches the card.

## What runs on the Sprite

- **The morning wake.** An automation wakes the Sprite at 06:00 Lagos time and lets it sleep again after: [scripts/setup.sh](scripts/setup.sh), [server/jobs/daily.ts](server/jobs/daily.ts).
- **The painting.** 96 frames on a canvas, through ffmpeg to an MP4, a GIF and a PNG: [card/render.ts](card/render.ts).
- **The disk.** People, cards, replies and every check live in SQLite on the Sprite: [server/db/index.ts](server/db/index.ts).
- **The public site.** One Node service behind the Sprite's own URL: [server/main.ts](server/main.ts).
- **A closed door.** The Sprite can reach three fact hosts and its connectors, and nothing else: [scripts/egress-policy.json](scripts/egress-policy.json).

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

[/proof](https://good-morning-ma-cavon.sprites.app/proof) shows the latest 30 runs with every fact checked, the latest 40 connector calls, the scheduled runs and the network rules in force, failures first. [docs/evidence.md](docs/evidence.md) has the timings and two failures made on purpose.

## Run your own

On your machine, with Node 22.12 or later and ffmpeg on the path:

```bash
npm ci
npm run build
npm start
```

Open http://localhost:8080. Cards, weather and sharing all work. The greeting comes from the fixed list, because the connectors only exist on a Sprite. To open your own pages, set `OWNER_KEY` in a `.env` file first: see [.env.example](.env.example).

```bash
npm run typecheck
npm run lint
npm test
```

On a Sprite, with [flyctl](https://fly.io/docs/flyctl/install/) logged in:

```bash
scripts/setup.sh your-org your-sprite Africa/Lagos
scripts/deploy.sh your-org your-sprite https://your-sprite-url.sprites.app
```

Between the two, connect Gemini, Deepgram and Pushover in the Fly dashboard and grant each to that Sprite only. Then put your Pushover user key in `~/.env` on the Sprite, where setup has already written an owner key and a session secret. The page at `/today` opens with the owner key.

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
