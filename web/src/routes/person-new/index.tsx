import { copy } from "../../../../content/copy.js";
import { Gold } from "../../ui/parts.js";
import { PersonForm } from "../../ui/PersonForm.js";

export function PersonNew() {
  return <><Gold level={2}>{copy.titles.personNew}</Gold><PersonForm person={null} /></>;
}
