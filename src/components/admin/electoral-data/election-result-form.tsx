"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { notify } from "@/components/notifications/notify";

type Candidate = { id: string; full_name: string };
type Party = { id: string; name: string; acronym: string | null };
type Area = {
  id: string;
  name: string;
  area_type: string;
  parent_id: string | null;
};
type Source = {
  id: string;
  title: string;
  publisher: string;
  verification_status: string;
};
type Election = { id: string; name: string; election_date: string | null };

const inputClass =
  "mt-1 w-full rounded-lg border border-line-soft bg-paper-raised px-3 py-3 text-sm text-ink outline-none focus:border-signal";

export type ElectionResultInitial = {
  id: string;
  election_id: string;
  electoral_area_id: string;
  candidate_id: string | null;
  party_id: string | null;
  votes_count: number;
  registered_voters: number | null;
  accredited_voters: number | null;
  result_type: "provisional" | "official";
  source_id: string | null;
  publication_status: string;
  verification_notes: string | null;
};

export default function ElectionResultForm({
  initialResult,
  elections,
  candidates,
  parties,
  areas,
  sources,
}: {
  /** Edit this result instead of creating one. */
  initialResult?: ElectionResultInitial;
  elections: Election[];
  candidates: Candidate[];
  parties: Party[];
  areas: Area[];
  sources: Source[];
}) {
  const router = useRouter();
  const initial = initialResult;
  const [electionId, setElectionId] = useState(initial?.election_id ?? "");
  const [areaId, setAreaId] = useState(initial?.electoral_area_id ?? "");
  const [candidateId, setCandidateId] = useState(initial?.candidate_id ?? "");
  const [partyId, setPartyId] = useState(initial?.party_id ?? "");
  const [sourceId, setSourceId] = useState(initial?.source_id ?? "");
  const [resultType, setResultType] = useState<"provisional" | "official">(initial?.result_type ?? "provisional");
  // Edits save as draft or verified, like new results; a published result
  // comes back as verified and must be published again.
  const [publicationStatus, setPublicationStatus] = useState(
    initial ? (initial.publication_status === "draft" ? "draft" : "verified") : "draft"
  );
  const [votes, setVotes] = useState(initial ? String(initial.votes_count) : "");
  const [registered, setRegistered] = useState(initial?.registered_voters != null ? String(initial.registered_voters) : "");
  const [accredited, setAccredited] = useState(initial?.accredited_voters != null ? String(initial.accredited_voters) : "");
  const [notes, setNotes] = useState(initial?.verification_notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedArea = areas.find((area) => area.id === areaId);

  const availableAreas = useMemo(() => {
    return areas.filter((area) => {
      if (area.area_type === "country") return true;
      return true;
    });
  }, [areas]);

  const accreditedExceedsRegistered =
    registered !== "" &&
    accredited !== "" &&
    Number(accredited) > Number(registered);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!electionId || !areaId) {
      setError("Select an election and electoral area.");
      return;
    }

    if (!candidateId && !partyId) {
      setError("Select at least a candidate or a political party.");
      return;
    }

    if (votes === "" || !Number.isSafeInteger(Number(votes)) || Number(votes) < 0) {
      setError("Enter a valid non-negative whole number for votes.");
      return;
    }

    if (registered !== "" && (!Number.isSafeInteger(Number(registered)) || Number(registered) < 0)) {
      setError("Registered voters must be a non-negative whole number.");
      return;
    }

    if (accredited !== "" && (!Number.isSafeInteger(Number(accredited)) || Number(accredited) < 0)) {
      setError("Accredited voters must be a non-negative whole number.");
      return;
    }

    if (accreditedExceedsRegistered) {
      setError("Accredited voters cannot exceed registered voters.");
      return;
    }

    if (publicationStatus !== "draft" && !sourceId) {
      setError("Attach a source before submitting a result for verification or publication.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(initial ? `/api/admin/election-results/${initial.id}` : "/api/admin/election-results", {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          election_id: electionId,
          electoral_area_id: areaId,
          candidate_id: candidateId || null,
          party_id: partyId || null,
          votes_count: Number(votes),
          registered_voters: registered === "" ? null : Number(registered),
          accredited_voters: accredited === "" ? null : Number(accredited),
          result_type: resultType,
          source_id: sourceId || null,
          publication_status: publicationStatus,
          verification_notes: notes.trim() || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save this result.");
      }

      notify.success(initial ? "Result updated" : "Result added");
      router.push("/admin/electoral-data/results");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-line-soft bg-paper-raised p-5 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          Election *
          <select
            required
            value={electionId}
            onChange={(event) => setElectionId(event.target.value)}
            className={inputClass}
          >
            <option value="">Select election</option>
            {elections.map((election) => (
              <option key={election.id} value={election.id}>
                {election.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-ink">
          Electoral area *
          <select
            required
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
            className={inputClass}
          >
            <option value="">Select electoral area</option>
            {availableAreas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name} ({area.area_type.replaceAll("_", " ")})
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedArea && (
        <p className="text-xs text-ink-subtle">
          Selected area: {selectedArea.name} · {selectedArea.area_type.replaceAll("_", " ")}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          Candidate
          <select
            value={candidateId}
            onChange={(event) => setCandidateId(event.target.value)}
            className={inputClass}
          >
            <option value="">No candidate selected</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.full_name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-ink">
          Political party
          <select
            value={partyId}
            onChange={(event) => setPartyId(event.target.value)}
            className={inputClass}
          >
            <option value="">No party selected</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>
                {party.name}{party.acronym ? ` (${party.acronym})` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-xs text-ink-subtle">
        Select a candidate, a party, or both. At least one is required.
      </p>

      <div className="grid gap-5 sm:grid-cols-3">
        <label className="text-sm font-medium text-ink">
          Votes received *
          <input
            required
            type="number"
            min="0"
            step="1"
            value={votes}
            onChange={(event) => setVotes(event.target.value)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium text-ink">
          Registered voters
          <input
            type="number"
            min="0"
            step="1"
            value={registered}
            onChange={(event) => setRegistered(event.target.value)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium text-ink">
          Accredited voters
          <input
            type="number"
            min="0"
            step="1"
            value={accredited}
            onChange={(event) => setAccredited(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          Result classification *
          <select
            value={resultType}
            onChange={(event) => setResultType(event.target.value as "provisional" | "official")}
            className={inputClass}
          >
            <option value="provisional">Provisional</option>
            <option value="official">Official</option>
          </select>
        </label>

        <label className="text-sm font-medium text-ink">
          Initial status *
          <select
            value={publicationStatus}
            onChange={(event) => setPublicationStatus(event.target.value)}
            className={inputClass}
          >
            <option value="draft">Draft</option>
            <option value="verified">Verified</option>
          </select>
        </label>
      </div>

      <label className="block text-sm font-medium text-ink">
        Supporting electoral source
        <select
          value={sourceId}
          onChange={(event) => setSourceId(event.target.value)}
          className={inputClass}
        >
          <option value="">No source selected</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title} — {source.publisher} ({source.verification_status})
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-ink">
        Verification notes
        <textarea
          rows={4}
          maxLength={5000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={inputClass}
          placeholder="Record the source details, verification observations or relevant context."
        />
      </label>

      {publicationStatus !== "draft" && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          A source is required when creating a result directly in verified status.
          You can save it as a draft and verify it later.
        </p>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-line-soft px-5 py-2.5 text-sm font-semibold text-ink-muted hover:bg-tint"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || accreditedExceedsRegistered}
          className="rounded-lg bg-signal px-5 py-2.5 text-sm font-semibold text-ink hover:bg-signal-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : initial ? "Save changes" : "Save result"}
        </button>
      </div>
    </form>
  );
}
