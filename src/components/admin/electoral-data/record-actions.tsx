"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { useConfirmation } from "@/components/notifications/confirmation-dialog";
import { notify } from "@/components/notifications/notify";
import { actionDanger, actionSecondary } from "@/components/admin/action-styles";
import { optimisticStore } from "@/lib/optimistic-store";

type Props = {
  /** The record's API endpoint, e.g. `/api/admin/parties/<id>`; DELETE is sent to it. */
  endpoint: string;
  /** Where the Edit link goes. Leave out for records edited elsewhere. */
  editHref?: string;
  /** Shown in the confirmation, e.g. the record's name. */
  label: string;
  /** What stops a delete, said before the user commits. */
  blockedBy?: string;
  /** After deleting from the record's own page, go here instead of refreshing it. */
  redirectTo?: string;
  /**
   * The row's OptimisticRow key. When given, the row disappears the moment the
   * delete is confirmed and comes back (with the reason) if the server refuses.
   */
  rowKey?: string;
};

/** Edit and Delete for any admin record. A refused delete explains why. */
export default function RecordActions({ endpoint, editHref, label, blockedBy, redirectTo, rowKey }: Props) {
  const router = useRouter();
  const confirm = useConfirmation();
  const [, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    const confirmed = await confirm({
      title: `Delete “${label}”?`,
      description: `This cannot be undone.${blockedBy ? ` ${blockedBy}` : ""}`,
      confirmText: "Delete",
      cancelText: "Keep it",
      destructive: true,
    });
    if (!confirmed) return;

    // Doherty threshold: answer the press now, not after the round trip.
    if (rowKey) optimisticStore.hideRow(rowKey);
    setLoading(true);
    setError("");

    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete this record.");
      }

      notify.success("Deleted", label);
      if (redirectTo) router.push(redirectTo);
      startTransition(() => router.refresh());
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      if (rowKey) {
        optimisticStore.showRow(rowKey);
        notify.error("Not deleted", message);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {editHref ? (
          <Link href={editHref} className={actionSecondary}>
            <Pencil size={14} aria-hidden="true" />
            Edit
          </Link>
        ) : null}
        <button type="button" onClick={handleDelete} disabled={loading} className={actionDanger}>
          <Trash2 size={14} aria-hidden="true" />
          {loading ? "Deleting…" : "Delete"}
        </button>
      </div>
      {error && (
        <p role="alert" className="max-w-xs text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
