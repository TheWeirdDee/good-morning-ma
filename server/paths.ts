import { existsSync } from "node:fs";

/** assets/ sits beside dist/ once built, and beside server/ when run from source. */
const built = new URL("../../assets/", import.meta.url);
export const assets = existsSync(new URL("fonts/", built)) ? built : new URL("../assets/", import.meta.url);
export const fontFolder = new URL("fonts/", assets);
export const sampleFolder = new URL("samples/", assets);
