"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FiArrowRight, FiLoader } from "react-icons/fi";
import {
  formatCompact,
  type DiffEntry,
  type DiffResult,
  type DiffStatus,
} from "@/lib/jsonDiff";

export type FilterTab = "all" | DiffStatus;

const PAGE_SIZE = 100;
const ANIMATION_ROW_LIMIT = 120;

const STATUS_STYLE: Record<
  DiffStatus,
  { label: string; dot: string; text: string }
> = {
  matched: { label: "MATCH", dot: "bg-slate-500", text: "text-slate-400" },
  added: { label: "ADDED", dot: "bg-[#38bdf8]", text: "text-[#38bdf8]" },
  removed: { label: "REMOVED", dot: "bg-rose-400", text: "text-rose-300" },
  modified: { label: "MODIFIED", dot: "bg-amber-300", text: "text-amber-200" },
};

interface DiffLedgerProps {
  diffResult: DiffResult | null;
  filteredEntries: DiffEntry[];
  visibleEntries: DiffEntry[];
  activeFilter: FilterTab;
  ignoreOrder: boolean;
  isComparing: boolean;
  durationMs: number | null;
  onFilterChange: (tab: FilterTab) => void;
  onLoadMore: () => void;
  onShowAll: () => void;
}

export default function DiffLedger({
  diffResult,
  filteredEntries,
  visibleEntries,
  activeFilter,
  ignoreOrder,
  isComparing,
  durationMs,
  onFilterChange,
  onLoadMore,
  onShowAll,
}: DiffLedgerProps) {
  const shouldAnimateRows = filteredEntries.length <= ANIMATION_ROW_LIMIT;
  const diffCount = diffResult
    ? diffResult.summary.added +
      diffResult.summary.removed +
      diffResult.summary.modified
    : 0;
  const remainingCount = filteredEntries.length - visibleEntries.length;

  const filterTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: diffResult?.entries.length ?? 0 },
    {
      id: "matched",
      label: "Matched",
      count: diffResult?.summary.matched ?? 0,
    },
    { id: "added", label: "Added", count: diffResult?.summary.added ?? 0 },
    {
      id: "removed",
      label: "Removed",
      count: diffResult?.summary.removed ?? 0,
    },
    {
      id: "modified",
      label: "Modified",
      count: diffResult?.summary.modified ?? 0,
    },
  ];

  return (
    <AnimatePresence mode="wait">
      {diffResult ? (
        <motion.section
          key="ledger"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#2b3540] pb-4 sm:flex-row sm:items-end">
            <div className="select-none">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8b9aa8]">
                {isComparing ? (
                  <span className="inline-flex items-center gap-2 text-[#38bdf8]">
                    <FiLoader className="h-3 w-3 animate-spin" />
                    Processing in worker
                  </span>
                ) : durationMs !== null ? (
                  `Worker · ${durationMs} ms · ${
                    ignoreOrder ? "Order Ignored" : "Strict Position"
                  }`
                ) : (
                  "Inspection Ledger"
                )}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-medium tracking-[-0.02em] text-[#e6edf3] sm:text-3xl">
                {diffResult.summary.isIdentical
                  ? "Payloads match with zero discrepancies."
                  : `${diffCount.toLocaleString()} discrepanc${
                      diffCount === 1 ? "y" : "ies"
                    } recorded.`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-5 select-none">
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onFilterChange(tab.id)}
                    className={`relative cursor-pointer pb-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      isActive
                        ? "font-semibold text-[#38bdf8]"
                        : "text-[#8b9aa8] hover:text-white"
                    }`}
                  >
                    {tab.label}{" "}
                    <span className="opacity-70">
                      {tab.count.toLocaleString()}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="activeTabUnderline"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 34,
                        }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1793d1]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-panel border-x border-b border-[#2b3540]">
            <div className="hidden select-none grid-cols-12 gap-4 border-b border-[#2b3540] bg-[#1a222b]/85 px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8b9aa8] md:grid">
              <div className="col-span-3">Path</div>
              <div className="col-span-2">State</div>
              <div className="col-span-3">Source (A)</div>
              <div className="col-span-1" />
              <div className="col-span-3">Target (B)</div>
            </div>

            {visibleEntries.length === 0 ? (
              <div className="px-5 py-12 text-center font-mono text-xs text-[#8b9aa8]">
                No entries match the current filter.
              </div>
            ) : (
              <div className="divide-y divide-[#232c35]">
                {visibleEntries.map((entry) => {
                  const style = STATUS_STYLE[entry.status];
                  const Row = shouldAnimateRows ? motion.div : "div";
                  const anim = shouldAnimateRows
                    ? {
                        initial: { opacity: 0 },
                        animate: { opacity: 1 },
                        transition: { duration: 0.16 },
                      }
                    : {};

                  return (
                    <Row
                      key={entry.id}
                      {...anim}
                      className="grid grid-cols-1 items-start gap-2 px-5 py-3 text-xs transition-colors hover:bg-[#1793d1]/[0.06] md:grid-cols-12 md:items-center md:gap-4"
                    >
                      <div className="col-span-3 break-all font-mono text-[11px] font-medium text-[#e6edf3]">
                        {entry.path}
                      </div>

                      <div className="col-span-2 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] select-none">
                        <span className={`h-1.5 w-1.5 ${style.dot}`} />
                        <span className={style.text}>{style.label}</span>
                      </div>

                      <div className="col-span-3 break-all font-mono text-[11px] text-slate-300">
                        <span className="mr-2 text-[10px] uppercase tracking-[0.12em] text-[#8b9aa8] select-none md:hidden">
                          A:
                        </span>
                        {formatCompact(entry.leftValue)}
                      </div>

                      <div className="col-span-1 hidden justify-center text-slate-600 md:flex">
                        <FiArrowRight className="h-3 w-3" />
                      </div>

                      <div className="col-span-3 break-all font-mono text-[11px] text-slate-300">
                        <span className="mr-2 text-[10px] uppercase tracking-[0.12em] text-[#8b9aa8] select-none md:hidden">
                          B:
                        </span>
                        {formatCompact(entry.rightValue)}
                      </div>
                    </Row>
                  );
                })}
              </div>
            )}

            {remainingCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2b3540] bg-[#1a222b]/75 px-4 py-3 font-mono text-[11px] text-[#8b9aa8] sm:px-5 select-none">
                <span>
                  Showing {visibleEntries.length.toLocaleString()} of{" "}
                  {filteredEntries.length.toLocaleString()}
                </span>
                <div className="flex items-center gap-4 uppercase tracking-[0.14em]">
                  <button
                    type="button"
                    onClick={onLoadMore}
                    className="cursor-pointer font-semibold text-[#38bdf8] transition-colors hover:text-white"
                  >
                    Load {Math.min(PAGE_SIZE, remainingCount)} more
                  </button>
                  {remainingCount > PAGE_SIZE && (
                    <button
                      type="button"
                      onClick={onShowAll}
                      className="cursor-pointer transition-colors hover:text-white"
                    >
                      Show all
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.section>
      ) : (
        <motion.section
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mt-12 border border-[#2b3540] bg-[#141a21]/70 px-6 py-12 text-center font-mono text-xs text-[#8b9aa8]"
        >
          {isComparing
            ? "Processing payloads in worker..."
            : "Provide valid JSON in both A and B to generate the ledger."}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
