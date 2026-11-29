"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Plus } from "lucide-react";
import { springs } from "@/lib/motion";

/**
 * Optional fields folded behind one large, full-width toggle.
 *
 * Hick's law: a form shows only the decisions it needs; optional ones wait
 * one tap away. Fitts's law: the toggle is a full-width, 48px target.
 * It starts open when any of its fields already holds a value (for example
 * after a failed submission restores what the person typed).
 */
export function MoreDetails({
  label,
  hint,
  filled = 0,
  filledLabel,
  children,
}: {
  label: string;
  hint?: string;
  /** How many of the folded fields hold a value. */
  filled?: number;
  /** e.g. "{count} added" */
  filledLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(filled > 0);
  const reduceMotion = useReducedMotion();
  const panelId = useId();

  return (
    <div className="rounded-xl border border-line-soft">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left transition-colors hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tint text-ink" aria-hidden="true">
          <Plus size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{label}</span>
          {hint ? <span className="block text-xs leading-5 text-ink-subtle">{hint}</span> : null}
        </span>
        {!open && filled > 0 && filledLabel ? (
          <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
            {filledLabel.replace("{count}", String(filled))}
          </span>
        ) : null}
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={springs.snappy}
          className="flex shrink-0 text-ink-muted"
          aria-hidden="true"
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="panel"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: reduceMotion ? { duration: 0.15 } : springs.exit }}
            transition={reduceMotion ? { duration: 0.15 } : springs.default}
            className="overflow-hidden"
          >
            <div className="border-t border-line-soft px-4 pt-4 pb-5">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
