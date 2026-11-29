import { connection } from "next/server";
import { isPublicEvidenceUrl } from "@/lib/public-evidence-url";
import Link from "next/link";
import { promiseSectors } from "@/lib/promise-sectors";
import {
  LocalizedDate,
  LocalizedField,
  LocalizedProgress,
  LocalizedSector,
  LocalizedText,
  UntranslatedNote,
} from "@/components/i18n/promise-translations";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminSupabase } from "@/lib/supabase/admin";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
} from "lucide-react";

export const instant = false;

const progressStyles: Record<string, string> = {
  not_started: "bg-tint text-ink-muted",
  in_progress: "bg-blue-50 text-blue-700",
  partially_fulfilled: "bg-amber-50 text-amber-700",
  fulfilled: "bg-green-50 text-green-700",
  stalled: "bg-red-50 text-red-700",
};

const notSpecified = <LocalizedText en="Not specified" ha="Ba a bayyana ba" />;

export default async function PromiseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const { data: promise, error } = await supabase
    .from("political_promises")
    .select(`
      *,
      id,
      title,
      description,
      sector,
      source_id,
      source_url,
      promise_date,
      target_date,
      progress_status,
      candidacy:candidacies!inner(
        office_title,
        candidate:candidates!inner(full_name, biography, photo_url),
        party:political_parties(name, acronym, logo_url),
        election:elections!inner(name, election_date, jurisdiction)
      )
    `)
    .eq("id", id)
    .eq("publication_status", "published")
    .single();

  if (error || !promise) notFound();

  const { data: updates } = await supabase
    .from("promise_progress_updates")
    .select(`
      id,
      progress_status,
      update_title,
      update_description,
      evidence_url,
      source_id,
      update_date
    `)
    .eq("promise_id", id)
    .eq("review_status", "approved")
    .order("update_date", { ascending: false });

  const sourceIds = [
    promise.source_id,
    ...(updates ?? []).map((update) => update.source_id),
  ].filter((value): value is string => Boolean(value));

  const { data: sources } = sourceIds.length
    ? await supabase
        .from("electoral_sources")
        .select("id, title, publisher, source_url, publication_date")
        .in("id", sourceIds)
        .eq("verification_status", "verified")
    : { data: [] };

  const sourceMap = new Map(
    (sources ?? []).map((source) => [source.id, source])
  );

  const candidacy = Array.isArray(promise.candidacy)
    ? promise.candidacy[0]
    : promise.candidacy;

  const candidate = Array.isArray(candidacy?.candidate)
    ? candidacy.candidate[0]
    : candidacy?.candidate;

  const party = Array.isArray(candidacy?.party)
    ? candidacy.party[0]
    : candidacy?.party;

  const election = Array.isArray(candidacy?.election)
    ? candidacy.election[0]
    : candidacy?.election;

  const originalSource = promise.source_id
    ? sourceMap.get(promise.source_id)
    : null;

  const approvedUpdates = updates ?? [];

  // RLS ensures this query only returns evidence released for public viewing.
  const updateIds = approvedUpdates.map((update) => update.id);

  const { data: evidenceRecords } = updateIds.length
    ? await supabase
        .from("promise_progress_evidence")
        .select(
          "id, progress_update_id, original_filename, mime_type, file_size, storage_path"
        )
        .in("progress_update_id", updateIds)
        .eq("publicly_visible", true)
        .order("created_at", { ascending: false })
    : { data: [] };

  // Generate short-lived links only for evidence returned by the public RLS query.
  const evidenceWithLinks = await Promise.all(
    (evidenceRecords ?? []).map(async (file) => {
      const { data } = await adminSupabase.storage
        .from("promise-progress-evidence")
        .createSignedUrl(file.storage_path, 300);

      return {
        ...file,
        signedUrl: data?.signedUrl ?? null,
      };
    })
  );

  const evidenceByUpdate = new Map<
    string,
    typeof evidenceWithLinks
  >();

  for (const file of evidenceWithLinks) {
    const existing = evidenceByUpdate.get(file.progress_update_id) ?? [];
    existing.push(file);
    evidenceByUpdate.set(file.progress_update_id, existing);
  }

  return (
    <main className="min-h-screen bg-paper">


      <div className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8">
        <Link
          href="/promise-tracker"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={16} />
          <LocalizedText en="Back to all promises" ha="Koma ga dukkan alƙawura" />
        </Link>

        <section className="rounded-xl border border-line-soft bg-paper-raised p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            {promiseSectors(promise).map((value) => (
              <span key={value} className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-ink">
                <LocalizedSector value={value} />
              </span>
            ))}

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                progressStyles[promise.progress_status] ??
                "bg-tint text-ink-muted"
              }`}
            >
              <LocalizedProgress value={promise.progress_status} />
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-bold text-ink sm:text-4xl">
            <LocalizedField en={promise.title} ha={promise.title_ha} />
          </h1>

          <UntranslatedNote hasHausa={Boolean(promise.description_ha?.trim())} className="mt-5" />

          <p className="mt-5 whitespace-pre-line text-base leading-8 text-ink-muted">
            <LocalizedField en={promise.description} ha={promise.description_ha} />
          </p>

          <div className="mt-8 grid gap-4 border-t border-line-soft pt-6 sm:grid-cols-2">
            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Promise date" ha="Ranar da aka yi alƙawari" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                <LocalizedDate value={promise.promise_date} />
              </p>
            </div>

            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Target date" ha="Ranar da ake sa ran cikawa" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                <LocalizedDate value={promise.target_date} />
              </p>
            </div>
          </div>

          {originalSource?.source_url && (
            <a
              href={originalSource.source_url}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline"
            >
              <FileText size={16} />
              <LocalizedText en="Original promise source" ha="Asalin tushen alƙawarin" />
              <ArrowUpRight size={15} />
            </a>
          )}
          {!originalSource && promise.source_url && (
            <a
              href={promise.source_url}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline"
            >
              <FileText size={16} />
              <LocalizedText en="View original promise source" ha="Duba asalin tushen alƙawarin" />
              <ArrowUpRight size={15} />
            </a>
          )}
        </section>

        <section className="rounded-xl border border-line-soft bg-paper-raised p-6 sm:p-8">
          <h2 className="text-ink font-heading text-xl font-bold tracking-tight">
            <LocalizedText en="Candidate and election" ha="Ɗan takara da zaɓe" />
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Candidate" ha="Ɗan takara" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                {candidate?.full_name ?? notSpecified}
              </p>
              {candidate?.biography && (
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                  {candidate.biography}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Political party" ha="Jam'iyyar siyasa" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                {party?.name ?? notSpecified}
                {party?.acronym ? ` (${party.acronym})` : ""}
              </p>
            </div>

            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Office" ha="Muƙami" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                {candidacy?.office_title ?? notSpecified}
              </p>
            </div>

            <div>
              <p className="text-xs text-ink-subtle">
                <LocalizedText en="Election" ha="Zaɓe" />
              </p>
              <p className="mt-1 font-semibold text-ink">
                {election?.name ?? notSpecified}
              </p>
              {election && (
                <p className="mt-1 text-sm text-ink-subtle">
                  {election.jurisdiction}
                  {election.election_date ? (
                    <>
                      {" · "}
                      <LocalizedDate value={election.election_date} />
                    </>
                  ) : null}
                </p>
              )}
            </div>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-ink font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              <LocalizedText en="Progress history" ha="Tarihin ci gaba" />
            </h2>
            <p className="mt-2 text-ink-muted text-base leading-7">
              <LocalizedText
                en="Updates below have been reviewed and approved by authorised electoral staff."
                ha="Ma'aikatan zaɓe masu izini sun tantance kuma sun amince da sabuntawar da ke ƙasa."
              />
            </p>
          </div>

          {approvedUpdates.length === 0 ? (
            <div className="rounded-xl border border-line-soft bg-paper-raised p-8 text-center">
              <Clock3 className="mx-auto text-ink-subtle" size={30} />
              <h3 className="mt-3 text-ink font-heading text-lg font-bold">
                <LocalizedText en="No approved updates yet" ha="Babu sabuntawar da aka amince da ita tukuna" />
              </h3>
              <p className="mt-2 text-sm text-ink-subtle">
                <LocalizedText
                  en="Progress reports will appear here after they have been reviewed and approved."
                  ha="Rahotannin ci gaba za su bayyana a nan bayan an tantance su kuma an amince da su."
                />
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {approvedUpdates.map((update) => {
                const source = update.source_id
                  ? sourceMap.get(update.source_id)
                  : null;

                return (
                  <article
                    key={update.id}
                    className="rounded-xl border border-line-soft bg-paper-raised p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-xs text-ink-subtle">
                        <CalendarDays size={14} />
                        <LocalizedDate value={update.update_date} />
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          progressStyles[update.progress_status] ??
                          "bg-tint text-ink-muted"
                        }`}
                      >
                        <LocalizedProgress value={update.progress_status} />
                      </span>
                    </div>

                    <h3 className="mt-4 text-ink font-heading text-lg font-bold">
                      {update.update_title}
                    </h3>

                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-muted">
                      {update.update_description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-4 border-t border-line-soft pt-4">
                      {isPublicEvidenceUrl(update.evidence_url) && (
                        <a
                          href={update.evidence_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline"
                        >
                          <LocalizedText en="View supporting evidence" ha="Duba hujjar da ke tabbatar da shi" />
                          <ArrowUpRight size={15} />
                        </a>
                      )}

                      {source?.source_url && (
                        <a
                          href={source.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline"
                        >
                          {source.title}
                          <ArrowUpRight size={15} />
                        </a>
                      )}

                      {(evidenceByUpdate.get(update.id) ?? []).map((file) =>
                        file.signedUrl ? (
                          <a
                            key={file.id}
                            href={file.signedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline"
                          >
                            <FileText size={15} />
                            {file.original_filename}
                            <ArrowUpRight size={14} />
                          </a>
                        ) : null
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <p className="flex items-start gap-2 text-xs leading-5 text-ink-subtle">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <LocalizedText
            en="The progress status reflects the latest approved update recorded by Aminiya Tracker. Publication does not independently establish that a commitment has been fulfilled."
            ha="Matsayin ci gaba yana nuna sabuntawa ta ƙarshe da Aminiya Tracker ta amince da ita. Wallafawa kaɗai ba ta tabbatar da cewa an cika alƙawari ba."
          />
        </p>
      </div>
    </main>
  );
}
