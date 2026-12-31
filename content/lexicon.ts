/**
 * The listener's English words. Each entry matches whole words and may use
 * regular expression marks, so "admit(ted)?" hears both forms.
 */
export interface Concern {
  words: readonly string[];
  /** Fits "She mentioned ___." Null means she said she isn't well. */
  thing: string | null;
}

/** Taken out before listening for worries, because they only sound like one. */
export const harmless: readonly string[] = [
  "(not|never|isn't|aren't) (been |be |fall |falling |ever )?(sick|ill|weak|alone|lonely|unwell|afraid|scared)",
  "don't be (afraid|scared)",
  "(no|any) (more )?(pain|pains|sickness|illness|fever|accident|death)(?= at all| any ?more| again|[.,!]| and| in jesus)",
  "never (enter|see|go to|know|experience|suffer|meet|visit|need) (\\w+ ){0,2}(hospitals?|sickness|accidents?|pains?|death|doctors?|clinics?)",
  "pressure cookers?", "(without|no|any) pressure",
  "(buy|bought|bags? of|packs? of|packets? of|cups? of|cubes? of|spoons? of|some|add|put) sugar", "sugar and (milk|flour|salt|tea|milo|garri|rice)", "(milk|flour|salt|tea|milo|garri|rice) and sugar", "sugar ?cane",
  "(fell|fallen) (asleep|in love)", "slipped my mind",
  "(is|be|become|became|now|as) (now )?(a |an )?(medical |qualified )?doctor(?! said| told)",
  "(leave|let|left) (me |him |her |it |them |that )?alone",
  "blood of (jesus|christ|the lamb)", "breath of (life|fresh air)",
  "(phone|battery|generator|gen|inverter|laptop|line) (is |has |just |was )*(died|dead)",
  "(jesus|christ|he) died for", "over death", "dying to (see|hear|meet|taste)", "(died|dying) (of|with) laugh(ter|ing)",
];

/** In order: the first one heard gives the reason on the screen. When in doubt a word stays in, because a needless call costs little. */
export const concerns: readonly Concern[] = [
  { words: ["(don't|do not) want to (live|be here|wake up|continue)", "want to die", "rather die", "rather be dead", "tired of (this |my )?(life|living)", "no reason to live", "end it all", "end my life", "kill myself"], thing: "feeling very low" },
  { words: ["hospitals?", "admitted (me|him|her|us|them|your)", "(been|was|is|got) admitted", "(rushed|carried) (me|him|her|them|your)", "ambulance", "oxygen", "intensive care"], thing: "the hospital" },
  { words: ["surgery", "surgeon", "operations?", "operate(d)?( on)?"], thing: "an operation" },
  { words: ["accidents?"], thing: "an accident" },
  { words: ["strokes?", "heart attack", "heart failure"], thing: "a stroke or heart trouble" },
  { words: ["collapsed?", "collapsing", "faint(ed|ing)?", "passed out", "unconscious"], thing: "collapsing" },
  { words: ["fell", "fallen", "slip(ped)?", "fall down"], thing: "a fall" },
  { words: ["passed (away|on)", "died", "dead", "death", "dying", "burial", "buried", "funeral", "(lost|losing) (my|your|our|her|his) (father|mother|husband|wife|brother|sister|son|daughter|uncle|aunt|aunty|auntie|baby|child|friend|grandmother|grandfather)"], thing: "a death" },
  { words: ["breath(e|ing|less)?", "chest", "asthma"], thing: "her breathing or her chest" },
  { words: ["bleed(s|ing)?", "blood"], thing: "blood" },
  { words: ["robbers?", "robbed", "robbery", "armed men", "gunmen", "thief", "thieves", "stole", "stolen", "burgl\\w+", "break in", "broke in(to)?"], thing: "a robbery" },
  { words: ["kidnap\\w*", "attack(ed|ing|s)?", "gunshots?", "shooting", "beat me", "beating me"], thing: "being in danger" },
  { words: ["police", "arrest(ed)?"], thing: "the police" },
  { words: ["(on|caught) fire", "fire outbreak", "burnt? (down|myself|my)", "flood(ed|ing|s)?"], thing: "a fire or a flood" },
  { words: ["clinics?", "nurses?"], thing: "the clinic" },
  { words: ["doctors?", "doctor's", "scan", "scans", "x ?-?ray"], thing: "the doctor" },
  { words: ["pressure", "bp", "b\\.? ?p\\.?", "hypertension", "hypertensive"], thing: "her pressure" },
  { words: ["sugar", "diabet\\w+"], thing: "her sugar" },
  { words: ["malaria", "typhoid", "fever", "feverish", "infection"], thing: "a fever" },
  { words: ["pains?", "painful", "paining", "ach(e|es|ing)", "\\w+aches?", "hurt(s|ing)?", "swollen", "swelling", "wound(s|ed)?", "injur\\w+", "broke my", "broken (leg|arm|hand|hip|bone|wrist|ankle)"], thing: "pain" },
  { words: ["drugs?"], thing: "her drugs" },
  { words: ["medicines?", "medications?", "tablets", "injections?"], thing: "her medicine" },
  { words: ["no food", "nothing to eat", "starving", "hungry", "(not|haven't|hasn't) eaten", "food (has |have |is |don )?finish(ed)?"], thing: "not having food" },
  {
    words: [
      "not feeling", "unwell", "(not|isn't|ain't|aren't) (been |feeling |too |very |so |really |all that |that |quite |at all |doing |doing too |doing so )*(well|fine|ok|okay|strong|alright|all right|myself|balanced)",
      "(i am|i'm|am) not (too |very |so )?good", "(don't|didn't|do not|did not|doesn't|does not) feel (too |very |so |at all )*(well|fine|good|ok|okay|strong|alright|myself)", "feel(ing)? (bad|terrible|awful|somehow|funny|worse)",
      "no dey (do me |feel |too )*(well|fine|good|strong)", "body no dey", "(getting|got|gotten|am|much) worse",
      "sick", "sickness", "ill", "illness", "weak", "weakness", "dizz\\w+", "vomit\\w*", "cough\\w*", "stooling", "diarrh\\w+", "shivering", "shaking",
      "(cannot|can't|can not|couldn't|could not|unable to) (even |really |properly )?(walk|stand|sleep|eat|see|hear|move|get up|swallow|sit)", "(haven't|have not|didn't|did not|not) (slept|sleep)",
    ],
    thing: null,
  },
  { words: ["alone", "lonely", "nobody (comes|visits|calls|cares)", "no one (comes|visits|calls|cares)"], thing: "being alone" },
  { words: ["afraid", "scared", "frightened", "in trouble", "threaten\\w*"], thing: "being afraid" },
];

/** Not about her body, but it can't wait. */
export const urgent: readonly string[] = ["urgent", "urgently", "emergency", "as soon as possible", "immediately"];

export const callMe: readonly string[] = [
  "(call|phone|ring) (me|us)", "(call|phone|ring) (your|ya) (mother|mum|mummy|mama|mom|ma)", "give (me|us) a (quick |little )?(call|ring)", "(call|phone|ring) (back|home)",
  "please call(?= when| as| now| today| tonight| tomorrow| back| if|[.,!?]|$)", "pick (up )?(your|my) (phone|calls?)", "answer (your|my) (phone|calls?)", "flash me",
];

export const askPhrases: readonly string[] = [
  "send (me|us)", "i need", "we need", "help me", "buy", "(?<!god |will |may |to |should |he )bring(?! you (joy|peace|favou?r|blessings?|good))", "(?<!has |have |had |to |will |may |god |spirit |did |they |he |she )come(?! from)",
  "when are you coming", "can you", "could you", "please send", "i want you to", "remember to", "don't forget",
];

/** "She's fine." has to be earned: at least one of these, and none of the worries above. A greeting such as "good morning" isn't enough. */
export const greetingWords: readonly string[] = ["good (morning|afternoon|evening|night|day)"];
export const gladWords: readonly string[] = [
  "thanks?", "thank you", "bless(ed|es|ing|ings)?", "happy", "happiness", "beautiful", "fine", "good", "well", "nice", "sweet", "love(d|s|ly)?", "smil(e|ed|es|ing)", "laugh(ed|ing)?",
  "enjoy(ed|ing)?", "praise", "amen", "congratulations", "welcome", "wonderful", "great", "proud", "joy", "glad", "excited", "prayed", "praying for you",
];

export const currencies: readonly { words: readonly string[]; name: string }[] = [
  { words: ["naira", "nairas", "ngn", "₦"], name: "naira" },
  { words: ["dollar", "dollars", "usd", "$"], name: "dollars" },
  { words: ["pound", "pounds", "gbp", "£"], name: "pounds" },
  { words: ["euro", "euros", "eur", "€"], name: "euros" },
];

/** Told to Deepgram ahead of time. Without it, "naira" came back as "error". */
export const expected: readonly string[] = ["naira"];
