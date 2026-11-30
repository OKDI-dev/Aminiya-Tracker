import { connection } from "next/server";
import { promiseSectors } from "@/lib/promise-sectors";
import { createClient } from "@/lib/supabase/server";
import { CalendarDays, CheckCircle2, Clock3, Target } from "lucide-react";
import PublicPageHero from "@/components/public-page-hero";
import { LocalizedText } from "@/components/i18n/promise-translations";
import PromiseList, { type PromiseCard } from "@/components/promises/promise-list";

export const instant = false;

export default async function PromiseTrackerPage() {
  await connection();

  const supabase = await createClient();

  const { data: promises, error } = await supabase
    .from("political_promises")
    .select(`
      *,
      id,
      title,
      description,
      sector,
      promise_date,
      target_date,
      progress_status,
      candidacy:candidacies!inner(
        office_title,
        candidate:candidates!inner(full_name),
        party:political_parties(name, acronym),
        election:elections!inner(name, election_date, jurisdiction)
      ),
      updates:promise_progress_updates(
        id,
        progress_status,
        update_title,
        update_description,
        evidence_url,
        update_date,
        review_status
      )
    `)
    .eq("publication_status", "published")
    .order("created_at", { ascending: false });

  const records = promises ?? [];

  const total = records.length;
  const fulfilled = records.filter(
    (item) => item.progress_status === "fulfilled"
  ).length;
  const inProgress = records.filter((item) =>
    ["in_progress", "partially_fulfilled"].includes(item.progress_status)
  ).length;

  return (
    <main className="min-h-screen bg-paper">
      <PublicPageHero
        title={
          <>
            <LocalizedText
              en="Track Political Promises."
              ha="Bibiyi Alƙawuran Siyasa."
            />
            <br />
            <span className="text-signal">
              <LocalizedText
                en="Follow Public Progress."
                ha="Kasance da Sanin Ci Gaban Aiki."
              />
            </span>
          </>
        }
        description={
          <LocalizedText
            en="Explore published political commitments and follow verified progress updates. Aminiya Tracker helps citizens compare what political candidates promise with what is reported to have been delivered."
            ha="Bincika alƙawuran siyasa da aka wallafa, sannan ka bibiyi sahihan bayanan ci gabansu. Aminiya Tracker na taimaka wa 'yan ƙasa su kwatanta alƙawuran 'yan takara da ayyukan da aka bayar da rahoton an aiwatar."
          />
        }
      />

      <div className="mx-auto max-w-7xl space-y-10 px-5 py-10 sm:px-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line-soft bg-paper-raised p-5">
            <Target className="text-signal" size={23} />
            <p className="mt-4 text-sm text-ink-subtle">
              <LocalizedText en="Published promises" ha="Alƙawuran da aka wallafa" />
            </p>
            <p className="mt-1 text-3xl font-bold text-ink">{total}</p>
          </div>

          <div className="rounded-xl border border-line-soft bg-paper-raised p-5">
            <Clock3 className="text-blue-600" size={23} />
            <p className="mt-4 text-sm text-ink-subtle">
              <LocalizedText
                en="In progress or partially fulfilled"
                ha="Ana kan aiki ko an cika wani ɓangare"
              />
            </p>
            <p className="mt-1 text-3xl font-bold text-ink">
              {inProgress}
            </p>
          </div>

          <div className="rounded-xl border border-line-soft bg-paper-raised p-5">
            <CheckCircle2 className="text-green-600" size={23} />
            <p className="mt-4 text-sm text-ink-subtle">
              <LocalizedText en="Marked as fulfilled" ha="An nuna cewa an cika" />
            </p>
            <p className="mt-1 text-3xl font-bold text-ink">
              {fulfilled}
            </p>
          </div>
        </section>

        <section>
          <div className="mb-6">
            <h2 className="text-ink font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              <LocalizedText
                en="Published political promises"
                ha="Alƙawuran siyasa da aka wallafa"
              />
            </h2>
            <p className="mt-2 text-ink-muted text-base leading-7">
              <LocalizedText
                en="Only promises approved for public viewing are displayed."
                ha="Alƙawuran da aka amince a nuna wa jama'a ne kawai ake nunawa."
              />
            </p>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              <LocalizedText
                en="We could not load the promise records. Please try again later."
                ha="An kasa ɗauko bayanan alƙawura. Da fatan za a sake gwadawa daga baya."
              />
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-line-soft bg-paper-raised p-10 text-center">
              <Target className="mx-auto text-ink-subtle" size={32} />
              <h3 className="mt-4 text-ink font-heading text-lg font-bold">
                <LocalizedText
                  en="No published promises yet"
                  ha="Babu alƙawuran da aka wallafa tukuna"
                />
              </h3>
              <p className="mt-2 text-sm text-ink-subtle">
                <LocalizedText
                  en="Published political commitments will appear here when they become available."
                  ha="Alƙawuran siyasa za su bayyana a nan idan an wallafa su."
                />
              </p>
            </div>
          ) : (
            <PromiseList
              promises={records.map((promise): PromiseCard => {
                const candidacy = Array.isArray(promise.candidacy)
                  ? promise.candidacy[0]
                  : promise.candidacy;
                const candidate = Array.isArray(candidacy?.candidate)
                  ? candidacy.candidate[0]
                  : candidacy?.candidate;
                const party = Array.isArray(candidacy?.party)
                  ? candidacy.party[0]
                  : candidacy?.party;

                return {
                  id: promise.id,
                  title: promise.title,
                  description: promise.description ?? null,
                  // "*" includes these once migration 027 is applied.
                  titleHa: promise.title_ha ?? null,
                  descriptionHa: promise.description_ha ?? null,
                  progressStatus: promise.progress_status,
                  sectors: promiseSectors(promise),
                  candidate: candidate?.full_name ?? null,
                  party: party ? (party.acronym ?? party.name) : null,
                  office: candidacy?.office_title ?? null,
                  approvedUpdates: ((promise.updates ?? []) as { review_status: string }[]).filter(
                    (update) => update.review_status === "approved"
                  ).length,
                };
              })}
            />
          )}
        </section>

        <p className="flex items-center gap-2 text-xs leading-5 text-ink-subtle">
          <CalendarDays size={15} />
          <LocalizedText
            en="Progress information reflects updates reviewed and approved by authorised Aminiya Tracker electoral staff."
            ha="Bayanan ci gaba suna nuna rahotannin da ma'aikatan Aminiya Tracker masu kula da zaɓe suka tantance kuma suka amince da su."
          />
        </p>
      </div>
    </main>
  );
}
