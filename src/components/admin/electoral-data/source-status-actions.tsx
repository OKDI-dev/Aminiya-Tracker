"use client";

import { useStatusMutation } from "@/components/admin/use-status-mutation";
import { actionPrimary, actionSecondary } from "@/components/admin/action-styles";

export default function SourceStatusActions({
  sourceId,
  status,
}: {
  sourceId: string;
  status: string;
}) {
  const { current, change } = useStatusMutation({
    statusKey: `electoral_sources:${sourceId}`,
    status,
    noun: "Source",
    send: (nextStatus) =>
      fetch("/api/admin/electoral-sources/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_id: sourceId, status: nextStatus }),
      }),
  });

  // The forward step in the workflow is the one filled button.
  const actions: { label: string; status: string; primary?: boolean }[] =
    current === "pending"
      ? [
          { label: "Verify", status: "verified", primary: true },
          { label: "Reject", status: "rejected" },
        ]
      : current === "verified"
        ? [{ label: "Return to pending", status: "pending" }]
        : [{ label: "Reopen", status: "pending" }];

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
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
