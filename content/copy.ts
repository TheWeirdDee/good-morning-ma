/** Every sentence a person can read in the product lives here. */
export const copy = {
  site: {
    name: "Good Morning Ma",
    oneLine:
      "Every morning, the glittery card she loves, with real news from her day. You press send.",
    ticker: {
      cardsMade: (count: number) => `Cards made: ${count}`,
      lastRun: (when: string) => `Last morning run: ${when}`,
    },
    counter: (count: number) => `Cards made: ${String(count).padStart(6, "0")}`,
    home: "Home",
  },

  titles: {
    home: "Good Morning Ma",
    card: "Her card",
    sampleReply: "When she replies",
    unlock: "Open your page",
    today: "This morning",
    send: "Send her card",
    people: "Your people",
    personNew: "Add someone",
    person: "Her details",
    history: "Her cards",
    replyNew: "Her voice note",
    reply: "What she said",
    styles: "All six styles",
    proof: "What was checked",
    missing: "This page has gone.",
  },

  home: {
    nameLabel: "Her name",
    namePlaceholder: "Mummy",
    cityLabel: "Her city",
    cityPlaceholder: "Ibadan",
    submit: "Make her card",
    linkReply: "Hear what happens when she replies",
    linkProof: "See what was checked",
    linkStyles: "All six styles",
    errors: {
      name: "Use letters only, up to 24.",
      cityNotFound: "We couldn't find that city. Try the nearest big town.",
      limit: "The card table is full right now. Come back in a little while.",
      down: "Something went wrong on our side. Try again.",
    },
    pickCity: "Which one is hers?",
  },

  card: {
    steps: {
      city: (city: string) => `Finding ${city}`,
      weather: "Reading today's weather",
      greeting: "Writing her greeting",
      paint: "Painting the card",
    },
    send: "Send it to her",
    save: "Save the card",
    savePicture: "Save a picture",
    checkedTitle: "What was checked",
    checked: {
      labels: {
        date: "Date",
        weather: "Weather",
        result: "Result",
        birthday: "Birthday",
        greeting: "Greeting",
        verse: "Verse",
      },
      status: { checked: "checked", failed: "failed", none: "none", off: "off" },
      weather: (words: string, time: string, ms: number) =>
        `Open-Meteo, ${words}, fetched ${time}, ${ms} ms`,
      greeting: "Written by the model, passed 5 code checks",
      verse: (reference: string) => `${reference}, from the fixed list`,
      weatherFailed: "Weather: the source didn't answer. Left off the card.",
      greetingFallback:
        "Greeting: from the fixed list. The model's line didn't pass the checks.",
    },
    hearReply: "Now hear what happens when she replies",
    gone: "This card has gone. Make a fresh one.",
    goHome: "Make a fresh card",
  },

  /** Lines drawn on the card itself, from checked values. */
  onCard: {
    headlines: {
      morning: "Good Morning",
      sunday: "Happy Sunday",
      week: "Happy New Week",
      month: "Happy New Month",
      year: "Happy New Year",
      birthday: "Happy Birthday",
    },
    weather: (city: string, degrees: number, words: string) =>
      `${city} today: ${degrees}° and ${words}`,
    umbrella: "carry your umbrella",
    result: (home: string, homeScore: number, awayScore: number, away: string) =>
      `${home} ${homeScore} - ${awayScore} ${away} last night`,
    birthday: (name: string) => `Today is ${name}'s birthday`,
  },

  sample: {
    label: "Sample voice note. Recorded for this demo with the speaker's consent.",
    listen: "Listen for me",
    tookMs: (ms: number) => `Heard in ${ms} ms`,
    failed: "We couldn't listen just now. Try again.",
    callMa: "Call Ma",
    callNote: "On your own page this dials her number.",
    otherA: "Hear the thank-you note",
    otherB: "Hear the note where she needs you",
  },

  unlock: {
    label: "Owner key",
    submit: "Open",
    wrong: "That key isn't right.",
    locked: "Too many tries. Wait a while, then try again.",
  },

  today: {
    made: (time: string) => `Made at ${time}, not sent yet`,
    sent: (time: string) => `Sent at ${time}`,
    skipped: "Skipped today",
    send: (name: string) => `Send it to ${name}`,
    changeStyle: "Change style",
    skip: "Skip today",
    didYouSend: "Did you send it?",
    yesSent: "Yes, sent",
    notYet: "Not yet",
    empty: (time: string) => `No card yet today. The next one is made at ${time}.`,
    makeNow: "Make one now",
    noPeople: "Add the first person you want to greet.",
    runFailed: (reason: string) => `This morning's run didn't finish. Reason: ${reason}`,
    reasonWeather: "weather source didn't answer.",
  },

  ping: {
    title: (name: string) => `${name}'s card is ready`,
    message: (weekday: string, weatherLine: string | null) =>
      weatherLine
        ? `${weekday}'s card. ${weatherLine}. Tap to send it yourself.`
        : `${weekday}'s card. Tap to send it yourself.`,
    weather: (city: string, degrees: number, words: string) =>
      `${city}: ${degrees}° and ${words}`,
    urlTitle: "Open the card",
  },

  people: {
    add: "Add someone",
    fields: {
      calledName: "What you call her",
      city: "Her city",
      signOff: "How you sign off",
      club: "Her club (optional)",
      flower: "Her favourite flower",
      verseList: "Her verses",
      speaks: "The language she speaks in voice notes",
      phone: "Her phone number, for the call button",
      birthdays: "Family birthdays",
      birthdayName: "Name",
      birthdayDay: "Day",
      birthdayMonth: "Month",
    },
    placeholders: { calledName: "Mummy", signOff: "From your daughter, Divine" },
    flowers: {
      rose: "Rose",
      sunflower: "Sunflower",
      daisy: "Daisy",
      lily: "Lily",
      pansy: "Pansy",
      other: "Other",
    },
    verseLists: {
      kjv: "Bible verses, King James Version",
      proverbs: "Proverbs",
      blessing: "A plain blessing",
    },
    languages: { en: "English", yo: "Yoruba", ha: "Hausa", sw: "Swahili" },
    save: "Save",
    saved: "Saved. Her next card uses this.",
    remove: "Remove",
    removeAsk: (name: string) => `Remove ${name} and her cards?`,
  },

  history: { empty: "Her cards will collect here." },

  reply: {
    pick: "Whose voice note is it?",
    add: "Add her voice note",
    consent: "She knows I use this to listen to her notes.",
    tooLong: "That note is too long to send in one go.",
    listening: (name: string) => `Listening to ${name}`,
    well: { headline: "She's fine.", button: "Send her tomorrow's card early" },
    asked: {
      headline: "She asked for something.",
      asks: "Asks",
      dates: "Dates",
      amounts: "Amounts",
      call: (name: string) => `Call ${name}`,
      done: "Mark as done",
    },
    unsure: "We couldn't hear this one clearly. Listen to it yourself.",
  },

  call: {
    headline: "Call her.",
    mentioned: (thing: string) => `She mentioned ${thing}.`,
    askedToCall: "She asked you to call.",
    notWell: "She said she isn't feeling well.",
    button: (name: string) => `Call ${name}`,
    play: "Play her note",
    everything: "Everything she said",
    back: "Back to cards",
  },

  styles: {
    names: {
      "rose-garden": "Rose Garden",
      "golden-sunrise": "Golden Sunrise",
      "morning-tea": "Morning Tea",
      "royal-blessing": "Royal Blessing",
      "butterfly-meadow": "Butterfly Meadow",
      "blue-peace": "Blue Peace",
    },
    makeThis: "Make this one",
  },

  proof: {
    top: "The model writes one or two sentences. Code picks the facts, checks them, draws them, and decides when to tell you to call.",
    lastRun: "Last scheduled run",
    runs: "The last 30 runs",
    runColumns: ["Time", "Fact", "Source", "Status", "Latency", "Note"],
    calls: "Connector calls",
    callColumns: ["Connector", "Path", "Status", "Milliseconds"],
    failures: "Failures",
    egress: "Where the Sprite may connect",
    where: "One Sprite in Virginia, on Fly's Free plan.",
    person: (n: number) => `Person ${n}`,
    empty: "The first scheduled run hasn't happened yet. Make a card and it appears here.",
  },
} as const;
