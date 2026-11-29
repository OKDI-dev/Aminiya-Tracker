"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import {
  ApprovedUpdatesCount,
  LocalizedField,
  LocalizedProgress,
  LocalizedSector,
  LocalizedText,
} from "@/components/i18n/promise-translations";
import { springs } from "@/lib/motion";

export type PromiseCard = {
  id: string;
  title: string;
  description: string | null;
  /** Hausa versions (migration 027); English shows when empty. */
  titleHa: string | null;
  descriptionHa: string | null;
  progressStatus: string;
  sectors: string[];
  candidate: string | null;
  party: string | null;
  office: string | null;
  approvedUpdates: number;
};

const progressStyles: Record<string, string> = {
  not_started: "bg-tint text-ink-muted",
  in_progress: "bg-blue-50 text-blue-700",
  partially_fulfilled: "bg-amber-50 text-amber-700",
  fulfilled: "bg-green-50 text-green-700",
  stalled: "bg-red-50 text-red-700",
};

/** The order a reader expects: from not begun to done, then the exception. */
const STATUS_ORDER = ["not_started", "in_progress", "partially_fulfilled", "fulfilled", "stalled"];

/**
 * Published promises with status filters.
 *
 * Hick's law: a long list is narrowed to the one status the reader cares
 * about, and only statuses that actually occur are offered. Doherty
 * threshold: filtering happens in the browser, so it answers instantly.
 * Fitts's law: each filter is a 44px pill.
 */
export default function PromiseList({ promises }: { promises: PromiseCard[] }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<string>("all");

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const promise of promises) {
      result.set(promise.progressStatus, (result.get(promise.progressStatus) ?? 0) + 1);
    }
    return result;
  }, [promises]);

  const statuses = [
    ...STATUS_ORDER.filter((value) => counts.has(value)),
    ...[...counts.keys()].filter((value) => !STATUS_ORDER.includes(value)),
  ];
  const showFilters = statuses.length > 1;
  const shown = status === "all" ? promises : promises.filter((promise) => promise.progressStatus === status);

  return (
    <div>
      {showFilters ? (
        <div className="mb-6">
          <LayoutGroup id="promise-filters">
            <div role="group" aria-label={t("promiseFilterLabel")} className="flex flex-wrap gap-2">
              {["all", ...statuses].map((value) => {
                const selected = status === value;
                const count = value === "all" ? promises.length : (counts.get(value) ?? 0);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setStatus(value)}
                    className={`relative inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                      selected ? "border-ink text-white" : "border-line bg-paper-raised text-ink hover:border-ink/40"
                    }`}
                  >
                    {selected ? (
                      <motion.span
                        layoutId="promise-filter-pill"
                        transition={springs.snappy}
                        className="absolute inset-0 rounded-full bg-ink"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative">
                      {value === "all" ? t("promiseFilterAll") : <LocalizedProgress value={value} />}
                    </span>
                    <span
                      className={`relative rounded-full px-1.5 text-xs tabular-nums ${
                        selected ? "bg-white/15 text-white" : "bg-tint text-ink-muted"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
          <p className="mt-3 text-sm text-ink-subtle tabular-nums" aria-live="polite">
            {t("promiseFilterShowing")
              .replace("{shown}", String(shown.length))
              .replace("{total}", String(promises.length))}
          </p>
        </div>
      ) : null}

      {shown.length === 0 ? (
        <p className="rounded-xl border border-line-soft bg-paper-raised p-8 text-center text-sm text-ink-subtle">
          {t("promiseFilterEmpty")}
        </p>
      ) : (
        <motion.ul layout className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((promise) => (
              <motion.li
                key={promise.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98, transition: springs.exit }}
                transition={springs.snappy}
              >
                <PromiseCardLink promise={promise} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

/** A short card: what, who, where it stands. The full record is one click away. */
function PromiseCardLink({ promise }: { promise: PromiseCard }) {
  const { approvedUpdates, sectors } = promise;

  return (
    <Link
      href={`/promise-tracker/${promise.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line-soft bg-paper-raised p-5 transition-[border-color,box-shadow] duration-300 hover:border-line hover:shadow-[0_20px_40px_-24px_rgb(20_33_61/0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            progressStyles[promise.progressStatus] ?? "bg-tint text-ink-muted"
          }`}
        >
          <LocalizedProgress value={promise.progressStatus} />
        </span>
        {sectors.slice(0, 2).map((value) => (
          <span key={value} className="rounded-full bg-tint px-3 py-1 text-xs font-medium text-ink">
            <LocalizedSector value={value} />
          </span>
        ))}
        {sectors.length > 2 ? (
          <span className="text-xs font-medium text-ink-subtle">+{sectors.length - 2}</span>
        ) : null}
      </div>

      <h3 className="mt-4 line-clamp-2 font-heading text-lg leading-snug font-bold text-ink">
        <LocalizedField en={promise.title} ha={promise.titleHa} />
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-muted">
        <LocalizedField en={promise.description ?? ""} ha={promise.descriptionHa} />
      </p>

      <p className="mt-4 truncate text-sm text-ink-muted">
        <span className="font-semibold text-ink">
          {promise.candidate ?? <LocalizedText en="Candidate not specified" ha="Ba a bayyana ɗan takara ba" />}
        </span>
        {promise.party ? ` · ${promise.party}` : ""}
        {promise.office ? ` · ${promise.office}` : ""}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line-soft pt-4 text-sm">
        <span className="text-ink-subtle tabular-nums">
          <ApprovedUpdatesCount count={approvedUpdates} />
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <span className="underline-offset-4 group-hover:underline">
            <LocalizedText en="View full promise" ha="Duba cikakken alƙawari" />
          </span>
          <ArrowRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
