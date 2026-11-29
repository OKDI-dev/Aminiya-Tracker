"use client";

import { createContext, useContext, useTransition, type ReactNode } from "react";
import Form from "next/form";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { actionSecondary } from "@/components/admin/action-styles";

const FilterPendingContext = createContext(false);

/**
 * Filters for server-rendered admin lists.
 *
 * Doherty threshold: next/form prefetches the list, and the navigation runs
 * on the client (no full page reload). Gulf of evaluation: the navigation is
 * a React transition, so the form knows while the server is answering and
 * says so (button spinner, "Updating…"). next/form alone can't: it calls
 * router.push from its own submit handler, which useFormStatus never sees.
 * Fitts's law: a select applies itself on change, so there is no trip to an
 * Apply button; typed searches still submit with Enter or the button.
 */
export function AdminFilterForm({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <FilterPendingContext.Provider value={pending}>
      <Form
        action=""
        className={className}
        aria-busy={pending}
        onChange={(event) => {
          if (event.target instanceof HTMLSelectElement) event.currentTarget.requestSubmit();
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const params = new URLSearchParams();
          for (const [key, value] of new FormData(event.currentTarget)) {
            if (typeof value === "string" && value.trim() !== "") params.set(key, value.trim());
          }
          const query = params.toString();
          startTransition(() => {
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
          });
        }}
      >
        {children}
      </Form>
    </FilterPendingContext.Provider>
  );
}

/** Submit for typed searches; shows the request is under way. */
export function FilterSubmit({ label = "Search" }: { label?: string }) {
  const pending = useContext(FilterPendingContext);
  return (
    <button type="submit" aria-busy={pending} className={actionSecondary}>
      {pending ? <Spinner aria-hidden="true" /> : <Search size={15} aria-hidden="true" />}
      {label}
    </button>
  );
}

/** For filter bars without a submit button: says the list is being updated. */
export function FilterStatus() {
  const pending = useContext(FilterPendingContext);
  return (
    <span role="status" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-ink-subtle">
      {pending ? (
        <>
          <Spinner aria-hidden="true" />
          Updating…
        </>
      ) : null}
    </span>
  );
}
