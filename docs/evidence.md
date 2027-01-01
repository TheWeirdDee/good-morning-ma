# Evidence

All of this ran on the live Sprite at https://good-morning-ma-cavon.sprites.app. Times are UTC. The latest runs and calls are on [/proof](https://good-morning-ma-cavon.sprites.app/proof), which keeps the newest 30 runs and 40 calls, so older rows here will have scrolled off it.

## Morning runs

| Fired | How | Exit | Cards | Message to the phone |
| --- | --- | --- | --- | --- |
| 31 Dec 2026, 18:04:57 | By hand, through `fly sprites automations run` | 0 | 1 | Pushover 200 in 184 ms |
| 1 Jan 2027, 05:00:10 | By itself, on schedule | 0 | 1 | Pushover 200 in 179 ms |

The schedule is `0 6 * * *`, Africa/Lagos. Scheduled runs are listed on `/proof` as they happen.

The run on 1 January woke the Sprite at 06:00 in Lagos and took 10 seconds. The weather took 157 ms, and the model's greeting took 3,348 ms and passed its checks. Nobody touched the Sprite.

Before the app existed, a test automation fired by itself at 16:36:01 and 16:37:01 on 31 December and exited 0 both times. The Sprite was suspended before and after the second one.

## A real card, sent

The card from that run was a Happy New Year card in Butterfly Meadow, for Mummy in Lagos. The message arrived on Divine's phone, and Divine sent the card to her. She has agreed to the cards.

The card now marks itself as sent when the phone says the share went through. Checked on Divine's iPhone with a real WhatsApp share on 1 January: the page went from "Sent at 07:14" to "Sent at 09:08" by itself, with no question asked.

## The judge path, five times

A fresh browser with no cookies, from Lagos to the Sprite in Virginia, 31 December 2026. The clock starts when "Make her card" is pressed.

| Width | City | Card playing | File ready to share |
| --- | --- | --- | --- |
| 375 px | Ibadan | 2.3 s | 10.8 s |
| 1280 px | Nairobi | 2.9 s | 13.0 s |
| 375 px | Lagos | 2.3 s | 9.8 s |
| 1280 px | Accra | 2.4 s | 11.4 s |
| 375 px | Ibadan | 2.2 s | 6.2 s |
| Median | | **2.3 s** | **10.8 s** |

## The two sample voice notes

Real recordings, sent to Deepgram live each time, three calls each on 31 December 2026.

| Note | Heard in | Confidence | Verdict |
| --- | --- | --- | --- |
| [A, a thank-you](../assets/samples/a.m4a), 7.9 s | 245, 400 and 866 ms | 0.97 | Well |
| [B, she needs you](../assets/samples/b.m4a), 6.7 s | 226, 298 and 619 ms | 0.97 | Call: "She mentioned the hospital." |

Confidence is the mean over the words.

## Two failures made on purpose

**The weather source cut off.** On 31 December at 18:06:04, with `api.open-meteo.com` taken off the Sprite's allow list:

- `curl: (6) Could not resolve host: api.open-meteo.com`
- The card was still made. Its ribbon held one line, the date, and no weather.
- The run is on `/proof` as weather, failed, with that same note. The rule was put back straight after.

**A recording with no words in it.** At 18:06:28, nine seconds of made-up noise went through the reply page. Deepgram answered 200 in 382 ms with an empty transcript. The verdict was Unsure, which tells the sender to listen for themselves.

## Connector round trips

| Connector | Path | Result |
| --- | --- | --- |
| Gemini, `gemini-3.5-flash-lite` | `/v1beta/models/gemini-3.5-flash-lite:generateContent` | 200 in 561, 762, 1077 and 2443 ms |
| Deepgram, an 11.3 s voice note | `/v1/listen` | 200 in 610 ms |
| Pushover | `/1/messages.json` | 200 in 184 ms |

Each connector only allows the paths the app uses. Deepgram's `/v1/speak` and Pushover's `/1/apps/limits.json` were tried from the Sprite and refused with 403.

## What the Sprite can reach

With [the rules](../scripts/egress-policy.json) on, the three fact hosts and the connector gateway answer. `example.com`, `registry.npmjs.org`, `github.com`, `api.deepgram.com` and `api.pushover.net` all fail with "Could not resolve host". The Sprite can read its rules but gets a 403 when it tries to change them.

## Versions

Sprites 2, Node 26.10.0, ffmpeg 8.0.1, Ubuntu 26.04. An iPhone on Safari 27 shared the MP4, the GIF and the PNG to WhatsApp, and the MP4 played in the chat.
