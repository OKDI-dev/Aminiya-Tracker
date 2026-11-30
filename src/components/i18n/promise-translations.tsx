"use client";

import { useLanguage } from "@/components/language-provider";
import { sectorLabel } from "@/lib/promise-sectors";

export function LocalizedText({
  en,
  ha,
}: {
  en: string;
  ha: string;
}) {
  const { language } = useLanguage();
  return <>{language === "ha" ? ha : en}</>;
}

/**
 * Staff-entered text with an optional Hausa version: Hausa readers get the
 * Hausa when it exists, otherwise the English.
 */
export function LocalizedField({ en, ha }: { en: string; ha?: string | null }) {
  const { language } = useLanguage();
  return <>{language === "ha" && ha?.trim() ? ha : en}</>;
}

/**
 * Said to Hausa readers when staff text has no Hausa version yet, so English
 * on a Hausa page reads as "not translated yet", not as a mistake.
 */
export function UntranslatedNote({ hasHausa, className = "" }: { hasHausa: boolean; className?: string }) {
  const { language } = useLanguage();
  if (language !== "ha" || hasHausa) return null;
  return (
    <p lang="ha" className={`rounded-lg bg-tint px-3 py-2 text-xs leading-5 text-ink-muted ${className}`}>
      Ba a fassara wannan bayani zuwa Hausa ba tukuna, don haka ga shi da Turanci.
    </p>
  );
}

/** "0 / 1 / n approved updates", with Hausa word order and agreement. */
export function ApprovedUpdatesCount({ count }: { count: number }) {
  const { language } = useLanguage();
  if (language === "ha") {
    if (count === 0) return <>Babu sabuntawar da aka amince da ita tukuna</>;
    if (count === 1) return <>Sabuntawa 1 da aka amince da ita</>;
    return <>Sabuntawa {count} da aka amince da su</>;
  }
  if (count === 0) return <>No approved updates yet</>;
  return <>{count} approved {count === 1 ? "update" : "updates"}</>;
}

const progressLabels: Record<string, { en: string; ha: string }> = {
  not_started: { en: "Not started", ha: "Ba a fara ba" },
  in_progress: { en: "In progress", ha: "Ana kan aiki" },
  partially_fulfilled: {
    en: "Partially fulfilled",
    ha: "An cika wani ɓangare",
  },
  fulfilled: { en: "Fulfilled", ha: "An cika" },
  stalled: { en: "Stalled", ha: "An dakatar" },
};

export function LocalizedProgress({ value }: { value: string }) {
  const { language } = useLanguage();
  const label = progressLabels[value];

  return <>{label ? label[language] : value.replaceAll("_", " ")}</>;
}

export function LocalizedSector({ value }: { value: string }) {
  const { language } = useLanguage();
  return <>{sectorLabel(value, language)}</>;
}

export function LocalizedDate({
  value,
}: {
  value: string | null;
}) {
  const { language } = useLanguage();

  if (!value) {
    return <>{language === "ha" ? "Ba a bayyana ba" : "Not specified"}</>;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return <>{language === "ha" ? "Ba a bayyana ba" : "Not specified"}</>;
  }

  return (
    <>
      {new Intl.DateTimeFormat(language === "ha" ? "ha-NG" : "en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date)}
    </>
  );
}
