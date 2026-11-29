"use client";

import { useStatusMutation } from "@/components/admin/use-status-mutation";
import { actionPrimary, actionSecondary } from "@/components/admin/action-styles";

type Status = "draft" | "published" | "archived";
type Table = "elections" | "candidates" | "political_parties" | "electoral_areas" | "candidacies";

type Props = {
  table: Table;
  id: string;
  status: Status;
};

const nouns: Record<Table, string> = {
  elections: "Election",
  candidates: "Candidate",
  political_parties: "Party",
  electoral_areas: "Area",
  candidacies: "Candidacy",
};

/** The usual next step comes first and is the only filled button. */
const actionsFor: Record<Status, { label: string; status: Status; primary?: boolean }[]> = {
  draft: [{ label: "Publish", status: "published", primary: true }],
  published: [
    { label: "Return to draft", status: "draft" },
    { label: "Archive", status: "archived" },
  ],
  archived: [{ label: "Restore to draft", status: "draft", primary: true }],
};

export default function StatusActions({ table, id, status }: Props) {
  const { current, change } = useStatusMutation({
    statusKey: `${table}:${id}`,
    status,
    noun: nouns[table],
    send: (nextStatus) =>
      fetch("/api/admin/electoral-data/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, id, status: nextStatus }),
      }),
  });

  return (
    <div className="flex min-w-[150px] flex-wrap gap-2">
      {(actionsFor[current as Status] ?? []).map((action) => (
        <button
          key={action.status}
          type="button"
          onClick={() => change(action.status)}
          className={action.primary ? actionPrimary : actionSecondary}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
