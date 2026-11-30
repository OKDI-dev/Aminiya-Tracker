"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { notify } from "@/components/notifications/notify";
import SectorPicker, { sectorPayload, type SectorSelection } from "@/components/admin/sector-picker";
import PromiseHausaFields from "@/components/admin/promise-hausa-fields";
import { sectorsToForm } from "@/lib/promise-sectors";

type PromiseRecord = {
  id: string;
  title: string;
  description: string;
  sector: string;
  /** Present once migration 025 is applied. */
  sectors?: string[] | null;
  /** Present once migration 027 is applied. */
  title_ha?: string | null;
  description_ha?: string | null;
  source_url: string | null;
  promise_date: string | null;
  target_date: string | null;
  progress_status: string;
  publication_status: string;
};

const statuses = [
  ["draft", "Draft"],
  ["published", "Published"],
  ["archived", "Archived"],
];

export default function PromiseDetail({
  record,
  candidacyLabel,
}: {
  record: PromiseRecord;
  candidacyLabel: string;
}) {
  const router = useRouter();

  const [form, setForm] = useState({
    title: record.title,
    description: record.description,
    title_ha: record.title_ha ?? "",
    description_ha: record.description_ha ?? "",
    source_url: record.source_url ?? "",
    promise_date: record.promise_date ?? "",
    target_date: record.target_date ?? "",
    publication_status: record.publication_status,
  });

  const [sectorSelection, setSectorSelection] = useState<SectorSelection>(() => sectorsToForm(record));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/promises/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, ...sectorPayload(sectorSelection) }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to update promise.");
        return;
      }

      setSuccess("Promise updated successfully.");
      notify.success("Promise updated", form.title.trim());
      router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "mt-2 w-full rounded-lg border border-line bg-paper-raised px-3 py-3 text-sm text-ink outline-none focus:border-signal focus:ring-1 focus:ring-signal";

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      <div>
        <p className="text-sm text-ink-subtle">{candidacyLabel}</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Manage political promise</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-tint px-3 py-1 text-ink-muted">
            Progress: {record.progress_status.replaceAll("_", " ")}
          </span>
          <span className="rounded-full bg-tint px-3 py-1 text-ink">
            Publication: {record.publication_status}
          </span>
        </div>
      </div>


      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-line-soft bg-paper-raised p-5 sm:p-7">
        <div>
          <label htmlFor="title" className="text-sm font-medium text-ink">Promise title</label>
          <input
            id="title"
            required
            minLength={5}
            maxLength={200}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="description" className="text-sm font-medium text-ink">Description</label>
          <textarea
            id="description"
            required
            minLength={20}
            maxLength={10000}
            rows={7}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className={fieldClass}
          />
        </div>

        <PromiseHausaFields titleHa={form.title_ha} descriptionHa={form.description_ha} onChange={update} />

        <SectorPicker value={sectorSelection} onChange={setSectorSelection} />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="promise_date" className="text-sm font-medium text-ink">Promise date</label>
            <input
              id="promise_date"
              type="date"
              value={form.promise_date}
              onChange={(e) => update("promise_date", e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="target_date" className="text-sm font-medium text-ink">Target date</label>
            <input
              id="target_date"
              type="date"
              min={form.promise_date || undefined}
              value={form.target_date}
              onChange={(e) => update("target_date", e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="source_url" className="text-sm font-medium text-ink">Source URL</label>
          <input
            id="source_url"
            type="url"
            value={form.source_url}
            onChange={(e) => update("source_url", e.target.value)}
            placeholder="https://..."
            className={fieldClass}
          />
        </div>

        <div className="rounded-lg border border-signal/20 bg-tint/60 p-4">
          <label htmlFor="publication_status" className="text-sm font-semibold text-ink">
            Publication status
          </label>
          <select
            id="publication_status"
            value={form.publication_status}
            onChange={(e) => update("publication_status", e.target.value)}
            className={fieldClass}
          >
            {statuses.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <p className="mt-2 text-xs text-ink-muted">
            Published promises become visible on the public tracker, provided their associated candidacy, candidate and election are also published.
          </p>
        </div>

        {/* Gulf of evaluation: the answer appears where the Save press happened. */}
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="flex justify-end border-t border-line-soft pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-signal px-5 py-3 text-sm font-semibold text-ink hover:bg-signal-hover disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
