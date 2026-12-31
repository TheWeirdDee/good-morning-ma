/** WMO weather codes to short phrases. A code that isn't here fails the weather check. */
export const weatherWords: ReadonlyMap<number, string> = new Map([
  [0, "sunny"],
  [1, "mostly sunny"],
  [2, "partly cloudy"],
  [3, "cloudy"],
  ...[5, 6, 7, 8, 9, 30, 31, 32, 33, 34, 35].map((code) => [code, "harmattan haze"] as const),
  [45, "fog"],
  [48, "fog"],
  ...[51, 53, 55, 56, 57, 61, 66, 80].map((code) => [code, "light rain"] as const),
  [63, "rain"],
  [81, "rain"],
  ...[65, 67, 82].map((code) => [code, "heavy rain"] as const),
  ...[71, 73, 77, 85].map((code) => [code, "snow"] as const),
  ...[75, 86].map((code) => [code, "heavy snow"] as const),
  ...[95, 96, 97, 99].map((code) => [code, "thunderstorm"] as const),
]);

/** Above this chance of rain, in percent, the card says to carry an umbrella. */
export const umbrellaAbove = 60;
