"use client";

import { Languages } from "lucide-react";

const fieldClass =
  "mt-2 w-full rounded-lg border border-line bg-paper-raised px-3 py-3 text-sm text-ink outline-none focus:border-signal focus:ring-1 focus:ring-signal";

/**
 * The Hausa version of a promise's title and description. Optional: when
 * empty, Hausa readers see the English, so a promise can be published
 * before its translation is ready.
 */
export default function PromiseHausaFields({
  titleHa,
  descriptionHa,
  onChange,
}: {
  titleHa: string;
  descriptionHa: string;
  onChange: (field: "title_ha" | "description_ha", value: string) => void;
}) {
  return (
    <fieldset className="space-y-4 rounded-xl border border-line-soft bg-tint/50 p-4 sm:p-5">
      <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-ink">
        <Languages size={16} aria-hidden="true" />
        Hausa version <span className="font-normal text-ink-subtle">(optional)</span>
      </legend>
      <p className="-mt-1 text-xs leading-5 text-ink-subtle">
        Shown to readers who choose Hausa. Leave a field empty and they see the English instead.
        Have a fluent Hausa speaker check the wording before publishing.
      </p>

      <div>
        <label htmlFor="title_ha" className="text-sm font-medium text-ink">
          Title in Hausa
        </label>
        <input
          id="title_ha"
          lang="ha"
          maxLength={200}
          value={titleHa}
          onChange={(event) => onChange("title_ha", event.target.value)}
          placeholder="e.g. Inganta samun kiwon lafiya a matakin farko"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="description_ha" className="text-sm font-medium text-ink">
          Description in Hausa
        </label>
        <textarea
          id="description_ha"
          lang="ha"
          rows={6}
          maxLength={10000}
          value={descriptionHa}
          onChange={(event) => onChange("description_ha", event.target.value)}
          className={fieldClass}
        />
        <p className="mt-1 text-xs text-ink-subtle">{descriptionHa.length}/10,000 characters</p>
      </div>
    </fieldset>
  );
}
