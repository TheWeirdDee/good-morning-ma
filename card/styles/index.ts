import type { StyleId } from "../spec.js";
import { bluePeace } from "./blue-peace.js";
import { butterflyMeadow } from "./butterfly-meadow.js";
import { goldenSunrise } from "./golden-sunrise.js";
import { morningTea } from "./morning-tea.js";
import { roseGarden } from "./rose-garden.js";
import { royalBlessing } from "./royal-blessing.js";
import type { Style } from "./style.js";

export const styles: Record<StyleId, Style> = {
  "rose-garden": roseGarden,
  "golden-sunrise": goldenSunrise,
  "morning-tea": morningTea,
  "royal-blessing": royalBlessing,
  "butterfly-meadow": butterflyMeadow,
  "blue-peace": bluePeace,
};
