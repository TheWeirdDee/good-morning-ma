import { copy } from "../../../../content/copy.js";
import type { Recipient } from "../../api.js";
import { useLoad } from "../../hooks.js";
import type { PageProps } from "../../router.js";
import { Gold, PillLink, Trouble, Waiting } from "../../ui/parts.js";
import { PersonForm } from "../../ui/PersonForm.js";

export function Person({ params }: PageProps) {
  const { result } = useLoad<Recipient>(`/api/owner/people/${params["id"] ?? ""}`);
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble action={<PillLink href="/people">{copy.titles.people}</PillLink>}>{result.status === 404 ? copy.titles.missing : copy.home.errors.down}</Trouble>;
  return <><Gold level={2}>{result.data.calledName}</Gold><PersonForm person={result.data} /></>;
}
