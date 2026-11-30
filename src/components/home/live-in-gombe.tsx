"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import { AnimatePresence, motion, useInView, useReducedMotion, type PanInfo, type Variants } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { LocalizedField, LocalizedProgress } from "@/components/i18n/promise-translations";
import { ControlButton } from "@/components/home/hero-calendar";
import { isMissingColumnError } from "@/lib/blurhash";
import { createClient } from "@/lib/supabase/client";
import { springs } from "@/lib/motion";
import { usePublicData } from "@/lib/swr";

/**
 * Set NEXT_PUBLIC_DEMO_PROOF=true (e.g. in .env.local) to preview this strip
 * with sample promises and sample counts while the database has no
 * published records. Real records always win; the sample is labelled and
 * never written anywhere. With the flag off and no records, the strip hides.
 */
const DEMO_PROOF = process.env.NEXT_PUBLIC_DEMO_PROOF === "true";

/** How long each promise stays up while the slideshow plays. */
const SLIDE_MS = 6000;
const MAX_PROMISES = 8;
/** A swipe this far (px) or this fast (px/s) moves to the neighbouring promise. */
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 400;

const slideVariants: Variants = {
  enter: (direction: number) => ({ x: direction * 56, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: springs.move },
  exit: (direction: number) => ({ x: direction * -56, opacity: 0, transition: springs.exit }),
};

type Counts = {
  communityIssues: { total: number; resolved: number };
  promises: { total: number };
};

type LatestPromise = {
  id: string;
  title: string;
  titleHa?: string | null;
  progress_status: string;
  candidate: string;
  office: string;
  reviewedUpdates: number;
};

const demo: { counts: Counts; promises: LatestPromise[] } = {
  counts: { communityIssues: { total: 31, resolved: 5 }, promises: { total: 12 } },
  promises: [
    {
      id: "demo-1",
      title: "Rehabilitate 40 rural boreholes across Gombe's LGAs (demo)",
      progress_status: "in_progress",
      candidate: "Sample Candidate",
      office: "Governor",
      reviewedUpdates: 2,
    },
    {
      id: "demo-2",
      title: "Free maternal care at every general hospital (demo)",
      progress_status: "not_started",
      candidate: "Sample Candidate",
      office: "Governor",
      reviewedUpdates: 0,
    },
    {
      id: "demo-3",
      title: "Pave the Gombe–Kumo road (demo)",
      progress_status: "fulfilled",
      candidate: "Another Candidate",
      office: "Senator",
      reviewedUpdates: 1,
    },
  ],
};

/** Matches the status chips on the Promise Tracker; the label carries the meaning. */
const statusTone: Record<string, string> = {
  not_started: "bg-tint text-ink-muted",
  in_progress: "bg-amber-50 text-amber-800",
  partially_fulfilled: "bg-amber-50 text-amber-800",
  fulfilled: "bg-green-50 text-green-800",
  stalled: "bg-red-50 text-red-800",
};

async function fetchLatestPromises(): Promise<LatestPromise[]> {
  const supabase = createClient();
  const query = (columns: string) =>
    supabase
      .from("political_promises")
      .select(
        `${columns},
         candidacy:candidacies!inner(office_title, candidate:candidates!inner(full_name)),
         updates:promise_progress_updates(review_status)`
      )
      .eq("publication_status", "published")
      .order("created_at", { ascending: false })
      .limit(MAX_PROMISES)
      .abortSignal(AbortSignal.timeout(15_000));

  // title_ha arrives with migration 027; without it, show English titles.
  let { data, error } = await query("id, title, title_ha, progress_status");
  if (isMissingColumnError(error)) ({ data, error } = await query("id, title, progress_status"));

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as {
    id: string;
    title: string;
    title_ha?: string | null;
    progress_status: string;
    candidacy: { office_title: string; candidate: { full_name: string } };
    updates: { review_status: string }[] | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    titleHa: row.title_ha ?? null,
    progress_status: row.progress_status,
    candidate: row.candidacy.candidate.full_name,
    office: row.candidacy.office_title,
    reviewedUpdates: (row.updates ?? []).filter((u) => u.review_status === "approved").length,
  }));
}

export default function LiveInGombe() {
  const { t } = useLanguage();
  const ledgerRef = useRef<HTMLDListElement>(null);
  // Counts roll up from zero the first time the ledger is seen.
  const ledgerSeen = useInView(ledgerRef, { once: true, margin: "0px 0px -15% 0px" });
  const { data: counts } = usePublicData<Counts>("/api/public/accountability", undefined, {
    revalidateOnFocus: false,
  });
  const { data: latest } = usePublicData<LatestPromise[]>(
    "public:latest-promises",
    fetchLatestPromises,
    { revalidateOnFocus: false }
  );

  const hasReal =
    (latest?.length ?? 0) > 0 || (counts?.promises.total ?? 0) > 0 || (counts?.communityIssues.total ?? 0) > 0;
  const isDemo = !hasReal && DEMO_PROOF;
  if (!hasReal && !isDemo) return null;

  const shownCounts = isDemo ? demo.counts : counts;
  const promises = isDemo ? demo.promises : (latest ?? []);

  const facts = shownCounts
    ? [
        { value: shownCounts.promises.total, label: t("livePromisesTracked") },
        { value: shownCounts.communityIssues.total, label: t("liveIssuesReported") },
        { value: shownCounts.communityIssues.resolved, label: t("liveIssuesResolved") },
      ]
    : [];

  return (
    <section aria-labelledby="live-heading" className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="max-w-2xl">
          <h2 id="live-heading" className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("liveHeading")}
          </h2>
          <p className="mt-3 text-base leading-7 text-ink-muted">{t("liveIntro")}</p>
        </div>
        <Link
          href="/about"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline"
        >
          {t("liveWhoRuns")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {isDemo ? (
        <p className="mt-4 inline-flex rounded-full border border-dashed border-ink-subtle px-3 py-1 text-xs font-semibold text-ink-muted">
          {t("liveDemoNote")}
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 rounded-3xl bg-paper-raised p-6 ring-1 ring-line-soft sm:p-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        {promises.length ? <PromiseSlideshow promises={promises} isDemo={isDemo} /> : null}

        {/* Counts as a plain ledger, not oversized stat tiles. */}
        <dl ref={ledgerRef} className="grid content-start gap-0 border-t border-line-soft lg:border-t-0 lg:border-l lg:pl-12">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-baseline justify-between gap-4 border-b border-line-soft py-3.5 last:border-b-0">
              <dt className="text-sm text-ink-muted">{fact.label}</dt>
              <dd className="font-heading text-2xl font-extrabold text-ink tabular-nums">
                <NumberFlow value={ledgerSeen ? fact.value : 0} willChange />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/**
 * The latest published promises, one at a time, like the hero's Civic
 * Calendar: arrows, swipe and the keyboard move it; hover, focus, a drag or
 * a reduced-motion preference hold it still.
 */
function PromiseSlideshow({ promises, isDemo }: { promises: LatestPromise[]; isDemo: boolean }) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  // A swipe ends with a click on the link underneath; this swallows it.
  const swipedRef = useRef(false);

  const count = promises.length;
  const active = index % count;
  const promise = promises[active];

  const playing = !reduceMotion && count > 1;
  const paused = !playing || hovered || focused || dragging;

  function step(delta: 1 | -1) {
    if (count < 2) return;
    setDirection(delta);
    setIndex((((active + delta) % count) + count) % count);
  }

  function onSwipeEnd(_: unknown, info: PanInfo) {
    setDragging(false);
    const { offset, velocity } = info;
    if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) step(1);
    else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) step(-1);
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-labelledby="live-heading"
      className="relative flex min-w-0 flex-col"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
      }}
    >
      {/* Room for a three-line title keeps the ledger and controls from jumping. */}
      <div className="relative min-h-[236px] overflow-hidden sm:min-h-[220px]" aria-live={paused ? "polite" : "off"}>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={promise.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            aria-roledescription="slide"
            aria-label={`${active + 1} ${t("heroCalendarOf")} ${count}`}
            drag={count > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            dragSnapToOrigin
            onDragStart={() => {
              swipedRef.current = true;
              setDragging(true);
            }}
            onDragEnd={onSwipeEnd}
            className="touch-pan-y"
          >
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                statusTone[promise.progress_status] ?? statusTone.not_started
              }`}
            >
              <LocalizedProgress value={promise.progress_status} />
            </span>
            <p className="mt-4 line-clamp-3 font-heading text-xl leading-snug font-bold text-balance sm:text-2xl">
              <LocalizedField en={promise.title} ha={promise.titleHa} />
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {t("livePromiseBy").replace("{name}", promise.candidate).replace("{office}", promise.office)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="text-ink-subtle tabular-nums">
                {promise.reviewedUpdates === 0
                  ? t("liveReviewedUpdatesNone")
                  : promise.reviewedUpdates === 1
                    ? t("liveReviewedUpdate")
                    : t("liveReviewedUpdates").replace("{count}", String(promise.reviewedUpdates))}
              </span>
              <Link
                href={isDemo ? "/promise-tracker" : `/promise-tracker/${promise.id}`}
                draggable={false}
                onClickCapture={(e) => {
                  if (swipedRef.current) {
                    e.preventDefault();
                    swipedRef.current = false;
                  }
                }}
                onPointerDown={() => {
                  swipedRef.current = false;
                }}
                className="group inline-flex min-h-11 items-center gap-2 font-semibold text-ink"
              >
                <span className="underline-offset-4 group-hover:underline">{t("liveSeeEvidence")}</span>
                <span className="flex size-8 items-center justify-center rounded-full bg-signal text-ink transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight size={15} aria-hidden="true" />
                </span>
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {count > 1 ? (
        <div className="mt-4 flex items-center justify-between gap-4">
          {/* The progress bar is the timer: when it fills, the next promise slides in. */}
          <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-ink/[0.06]" aria-hidden="true">
            {playing ? (
              <span
                key={promise.id}
                data-paused={paused}
                onAnimationEnd={() => step(1)}
                style={{ "--hero-slide-ms": `${SLIDE_MS}ms` } as CSSProperties}
                className="hero-calendar-progress block h-full bg-signal"
              />
            ) : null}
          </div>
          <span className="shrink-0 text-sm tabular-nums text-ink-subtle">
            {active + 1} {t("heroCalendarOf")} {count}
          </span>
          <div className="-mr-1.5 flex shrink-0 items-center">
            <ControlButton label={t("livePromisePrevious")} onClick={() => step(-1)}>
              <ChevronLeft size={15} />
            </ControlButton>
            <ControlButton label={t("livePromiseNext")} onClick={() => step(1)}>
              <ChevronRight size={15} />
            </ControlButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
