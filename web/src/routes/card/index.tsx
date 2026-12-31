import { copy } from "../../../../content/copy.js";
import type { PageProps } from "../../router.js";
import { CardStage } from "../../ui/CardStage.js";
import { Gold } from "../../ui/parts.js";

export function Card({ params }: PageProps) {
  return <><Gold level={2}>{copy.titles.card}</Gold><CardStage id={params["id"] ?? ""} mode="visitor" /></>;
}
