"use client";

import type { ReactNode } from "react";
import Form from "next/form";
import { useFormStatus } from "react-dom";
import { Search } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { actionSecondary } from "@/components/admin/action-styles";

/**
 * Filters for server-rendered admin lists.
 *
 * Doherty threshold: next/form navigates on the client (no full page reload)
 * and the list is prefetched, so a filter answers in well under 400ms, with
 * a spinner on the button if the server takes longer.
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
  return (
    <Form
      action=""
      replace
      scroll={false}
      className={className}
      onChange={(event) => {
        if (event.target instanceof HTMLSelectElement) event.currentTarget.requestSubmit();
      }}
    >
      {children}
    </Form>
  );
}

/** Submit for typed searches; shows the request is under way. */
export function FilterSubmit({ label = "Search" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" aria-busy={pending} className={actionSecondary}>
      {pending ? <Spinner aria-hidden="true" /> : <Search size={15} aria-hidden="true" />}
      {label}
    </button>
  );
}
