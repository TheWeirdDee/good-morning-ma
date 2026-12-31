import { copy } from "../../../../content/copy.js";
import type { PageProps } from "../../router.js";
import { CardStage } from "../../ui/CardStage.js";
import { Gold } from "../../ui/parts.js";

export function Send({ params }: PageProps) {
  return <><Gold level={2}>{copy.titles.send}</Gold><CardStage id={params["id"] ?? ""} token={new URLSearchParams(window.location.search).get("k")} mode="sender" /></>;
}
