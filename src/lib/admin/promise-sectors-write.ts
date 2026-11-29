import "server-only";

import { isMissingColumnError } from "@/lib/blurhash";

export const SECTORS_MIGRATION_NEEDED =
  "Saving more than one sector or a typed-in sector needs database migration 025_promise_sectors.sql. Apply it in Supabase, or choose one listed sector for now.";

export const HAUSA_MIGRATION_NEEDED =
  "Saving the Hausa title or description needs database migration 027_promise_hausa.sql. Apply it in Supabase, or leave the Hausa fields empty for now.";

type WriteResult = { error: { code?: string; message?: string } | null };

export type HausaFields = { title_ha: string | null; description_ha: string | null };

function missing(error: WriteResult["error"], pattern: RegExp) {
  return isMissingColumnError(error) && pattern.test(error?.message ?? "");
}

/**
 * Write a promise with its `sectors` list and Hausa text. On a database
 * missing either column (migration 025 or 027 not applied), retry without it
 * when nothing would be lost; otherwise report which migration is needed
 * instead of silently dropping what staff entered.
 */
export async function writeWithSectors<T extends WriteResult>(
  write: (values: Record<string, unknown>) => PromiseLike<T>,
  values: Record<string, unknown>,
  sectors: string[],
  primary: string,
  hausa?: HausaFields
): Promise<T | { migrationNeeded: string }> {
  const fields: Record<string, unknown> = { ...values, sector: primary, sectors, ...hausa };
  const hasHausa = Boolean(hausa?.title_ha || hausa?.description_ha);
  const sectorsLossless = sectors.length === 1 && sectors[0] === primary;

  // At most one retry per optional column.
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await write(fields);
    if (!isMissingColumnError(result.error)) return result;

    if (missing(result.error, /title_ha|description_ha/) && "title_ha" in fields) {
      if (hasHausa) return { migrationNeeded: HAUSA_MIGRATION_NEEDED };
      delete fields.title_ha;
      delete fields.description_ha;
      continue;
    }

    if (missing(result.error, /\bsectors\b/) && "sectors" in fields) {
      if (!sectorsLossless) return { migrationNeeded: SECTORS_MIGRATION_NEEDED };
      delete fields.sectors;
      continue;
    }

    return result;
  }

  return write(fields);
}

/** Optional Hausa fields from a request body: trimmed, empty → null. */
export function parseHausa(body: { title_ha?: unknown; description_ha?: unknown }):
  | HausaFields
  | { error: string } {
  const title_ha = String(body.title_ha ?? "").trim() || null;
  const description_ha = String(body.description_ha ?? "").trim() || null;

  if (title_ha && (title_ha.length < 2 || title_ha.length > 200)) {
    return { error: "The Hausa title must be between 2 and 200 characters." };
  }
  if (description_ha && description_ha.length > 10000) {
    return { error: "The Hausa description must be 10,000 characters or fewer." };
  }
  return { title_ha, description_ha };
}
