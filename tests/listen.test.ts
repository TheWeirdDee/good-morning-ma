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
  ["I ate rice and I slept like a baby.", "unsure", null],
  ["You are welcome my love. Greet everybody.", "well", null],
  ["That weekly prayer was sweet.", "well", null],
  ["The flowers are painted red.", "unsure", null],
  ["Your card had two birds in it.", "unsure", null],
  ["Good morning. I will call you later.", "unsure", null],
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

/** Found by an outside reader: each one used to come back as Well or Asked. */
const worries: readonly string[] = [
  "I collapsed yesterday in the kitchen.",
  "I could not breathe well last night, my chest was tight.",
  "They admitted me since yesterday.",
  "I am not fine my dear.",
  "I'm not okay.",
  "I'm not too well.",
  "I am not very well today. God is in control.",
  "I have been having fever since Sunday.",
  "It is malaria again o. Thank you for the card.",
  "I have been vomiting since morning.",
  "My head is aching me seriously.",
  "I have headache.",
  "My leg is swollen, I cannot walk.",
  "I slipped in the bathroom.",
  "I fainted in church.",
  "I am bleeding.",
  "Your father had a stroke.",
  "Body no dey do me well.",
  "My body is not strong at all.",
  "Your uncle has passed away.",
  "Robbers came to the house.",
  "There is no food in the house.",
  "I don't want to live like this any more.",
  "Please call.",
  "Call your mother, it is urgent.",
  "Give me a ring.",
  "They want to operate on me next week.",
  "The surgery is on Friday.",
  "You should come for a scan with me.",
  "Thank you for the beautiful card. God bless you. But I have not been feeling fine.",
  "I didn't sleep at all.",
  "They stole my phone.",
  "I haven't eaten since yesterday.",
  "We lost your uncle.",
  "I'm scared to be in this house.",
  "My blood pressure was one eighty over a hundred.",
  "God bless you. I am managing, the leg is paining me small.",
  "Nobody visits me again.",
  "I'm feeling somehow.",
  "It is very urgent.",
  // Found in the audit: each of these came back as "She's fine."
  "God bless you. I can't bear any more pain.", "God bless you my dear. They left me alone in the house.", "Thank you for the card. I have some sugar problem.",
  "Thank you. I never see doctor since.", "Thank you my dear. I was crying all night.", "God bless you. I am so worried.", "Thank you. I am suffering here.",
  "God bless you. They hospitalised your father.", "Thank you my dear. They found a lump in my breast.", "Thank you. It is cancer.", "God bless you. I have no strength.",
  "Thank you. My eyes are not seeing well.", "God bless you. My heart is beating too fast.", "Thank you. There is no money in this house.", "God bless you. Your brother is missing.",
  "Thank you. I had a seizure.", "My hand is numb. Thank you for the card.", "Thank you. The landlord wants to throw us out.", "I miss you so much, I am sad. God bless you.",
];
/** Not a worry any list knows, but never "She's fine." either. */
const unplaced: readonly string[] = [
  "I am not happy.", "I am not happy with you at all.", "It is not good, my dear.", "Thank you. I am tired.", "Thank you for the card. It is on my neck now.", "God bless you. Things are very hard here.",
  "Thank you. He did not come back.", "I am fine, but things are somehow.", "We went to church last Sunday and it was long.", "Well, the light went again.",
];
const calm: readonly string[] = [
  "I am not sick, I am very well.",
  "I have no pain at all, praise God.",
  "May you never enter hospital in Jesus name. Amen.",
  "I used the pressure cooker and the meat was nice.",
  "Your cousin is now a doctor. We are so happy.",
  "I fell asleep early. Thank you for the card.",
  "You are not alone, God is with you. God bless you.",
  "God bless you a thousand times.",
  "You are one in a million. I love you.",
  "May God bring you favour. Amen.",
  "I cover you with the blood of Jesus. Amen.",
  "The rain has come, thank God.",
  "We went to church last Sunday and it was beautiful. God bless you.", "We went to church on Sunday, it was beautiful.", "I cried with joy when I saw it. Thank you.",
  "Good morning my daughter. Thank you for the beautiful card. It made me smile. I am very happy today. God bless you.",
];

describe("the verdict", () => {
  it.each(worries)("is Call for: %s", (transcript) => { expect(hear(transcript).verdict).toBe("call"); });
  it.each(unplaced)("is Unsure for: %s", (transcript) => { expect(hear(transcript).verdict).toBe("unsure"); });
  it.each(calm)("is Well for: %s", (transcript) => { expect(hear(transcript).verdict).toBe("well"); });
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
    ["It is on February 14th.", "2027-02-14"], ["The 14th of February.", "2027-02-14"], ["Since last Monday.", "2026-12-28"], ["We went on Sunday.", "2026-12-27"], ["I will come on Sunday.", "2027-01-03"],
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
