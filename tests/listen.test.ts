import { describe, expect, it } from "vitest";
import { findAmounts, readNumber } from "../server/listen/amounts.js";
import { findDates } from "../server/listen/dates.js";
import { decide, findAsks } from "../server/listen/verdict.js";
import { dayOf } from "../server/time.js";

const thursday = dayOf(2026, 12, 31);
const hear = (transcript: string, confidence = 0.95, language: "en" | "yo" | "ha" | "sw" = "en") => decide({ transcript, confidence, listenMs: 1 }, thursday, language);

const table: readonly (readonly [string, "well" | "asked" | "call" | "unsure", string | null])[] = [
  // Well
  ["Good morning my daughter. Thank you for the beautiful card. It made me smile. I am very happy today. God bless you.", "well", null],
  ["Thank you my dear. I saw it. Very beautiful.", "well", null],
  ["We went to church and the choir sang so well.", "well", null],
  ["Happy new year to you and all your friends.", "well", null],
  ["I ate rice and I slept like a baby.", "well", null],
  ["You are welcome my love. Greet everybody.", "well", null],
  ["That weekly prayer was sweet.", "well", null],
  ["The flowers are painted red.", "well", null],
  ["Your card had two birds in it.", "well", null],
  ["I will call you later.", "well", null],
  // Asked
  ["Good morning, my dear. Please send me the 20,000 naira I asked for before Friday.", "asked", null],
  ["When are you coming home?", "asked", null],
  ["Can you greet your brother for me?", "asked", null],
  ["Please buy tomatoes on your way.", "asked", null],
  ["I need a new phone.", "asked", null],
  ["Help me ask your uncle about the land.", "asked", null],
  ["Bring the children on Saturday.", "asked", null],
  ["The party is on the 5th.", "asked", null],
  ["The wedding is on 14 February.", "asked", null],
  ["They are charging fifty thousand.", "asked", null],
  ["It costs $40 now.", "asked", null],
  ["The meeting is tomorrow.", "asked", null],
  ["We will see next week.", "asked", null],
  ["Send us the pictures.", "asked", null],
  ["The rent is 1.5 million naira.", "asked", null],
  // Call
  ["Good morning. I went to the hospital yesterday, my pressure was high. Call me when you see this.", "call", "She mentioned the hospital."],
  ["Call me when you see this.", "call", "She asked you to call."],
  ["Please give me a call.", "call", "She asked you to call."],
  ["My pressure is high again.", "call", "She mentioned her pressure."],
  ["I am not feeling fine at all.", "call", "She said she isn't feeling well."],
  ["I am not well today.", "call", "She said she isn't feeling well."],
  ["I have been sick since Monday.", "call", "She said she isn't feeling well."],
  ["My body is weak.", "call", "She said she isn't feeling well."],
  ["There is pain in my leg.", "call", "She mentioned pain."],
  ["My knee is paining me.", "call", "She mentioned pain."],
  ["I fell in the kitchen but I am fine.", "call", "She mentioned a fall."],
  ["The doctor said I should rest.", "call", "She mentioned the doctor."],
  ["I went to the clinic.", "call", "She mentioned the clinic."],
  ["My sugar was up this morning.", "call", "She mentioned her sugar."],
  ["My drugs have finished, send me 5,000 naira.", "call", "She mentioned her drugs."],
  ["I have not taken my medicine.", "call", "She mentioned her medicine."],
  ["There was an accident on our road.", "call", "She mentioned an accident."],
  ["I am always alone in this house.", "call", "She mentioned being alone."],
  // Unsure
  ["", "unsure", null],
  ["   ", "unsure", null],
];

describe("the verdict", () => {
  it.each(table)("%s", (transcript, verdict, reason) => {
    expect(hear(transcript)).toMatchObject({ verdict, reason });
  });
  it("has at least 40 transcripts", () => { expect(table.length).toBeGreaterThanOrEqual(40); });
  it("is Unsure below 0.6, and Well from there", () => {
    expect(hear("Thank you my dear.", 0.59).verdict).toBe("unsure");
    expect(hear("Thank you my dear.", 0.6).verdict).toBe("well");
  });
  it("still says Call when a worry was heard badly", () => {
    expect(hear("I am in the hospital.", 0.3).verdict).toBe("call");
  });
  it.each(["yo", "ha", "sw"] as const)("is Unsure for %s, with the transcript kept", (language) => {
    expect(hear("E kaaro omo mi", 0.99, language)).toMatchObject({ verdict: "unsure", transcript: "E kaaro omo mi" });
  });
});

describe("amounts", () => {
  it.each([
    ["Send 20,000 naira.", "20,000", "naira"], ["Send ₦20,000 today.", "20,000", "naira"], ["Send N5000 please.", "5,000", "naira"],
    ["I paid twenty thousand naira.", "20,000", "naira"], ["It is two hundred and fifty dollars.", "250", "dollars"],
    ["Give him 20k.", "20,000", ""], ["The rent is 1.5 million naira.", "1,500,000", "naira"], ["He sent £30.", "30", "pounds"],
    ["I want a thousand naira.", "1,000", "naira"], ["It was a hundred and twenty thousand naira.", "120,000", "naira"],
  ])("%s", (text, value, currency) => {
    expect(findAmounts(text)).toEqual([{ value, currency, sentence: text }]);
  });
  it.each(["I have three children.", "It is 6 o'clock.", "Psalm 23 is my favourite."])("not in: %s", (text) => {
    expect(findAmounts(text)).toEqual([]);
  });
  it("reads number words", () => { expect(readNumber("two hundred and fifty")).toBe(250); });
});

describe("dates, from Thursday 31 December 2026", () => {
  it.each([
    ["Come today.", "2026-12-31"], ["Come tomorrow.", "2027-01-01"], ["The day after tomorrow.", "2027-01-02"],
    ["Before Friday.", "2027-01-01"], ["On Thursday.", "2027-01-07"], ["Next week is fine.", "2027-01-07"],
    ["On the 5th.", "2027-01-05"], ["On the 31st.", "2026-12-31"], ["It is on 14 February.", "2027-02-14"],
    ["It is on February 14th.", "2027-02-14"], ["The 14th of February.", "2027-02-14"], ["Since last Monday.", "2026-12-28"],
  ])("%s is %s", (text, iso) => {
    expect(findDates(text, thursday).map((d) => d.iso)).toEqual([iso]);
  });
  it("skips a day that doesn't exist", () => { expect(findDates("On 31 February.", thursday)).toEqual([]); });
});

it("quotes the sentence an ask came from", () => {
  expect(findAsks("Good morning. My dear, please send me 20,000 naira before Friday. Thank you.")).toEqual([
    { text: "Send me 20,000 naira before Friday", sentence: "My dear, please send me 20,000 naira before Friday." },
  ]);
});
