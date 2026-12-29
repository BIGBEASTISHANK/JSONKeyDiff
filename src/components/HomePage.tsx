"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiCode,
  FiCopy,
  FiEdit3,
  FiLoader,
  FiMinusCircle,
  FiPlusCircle,
  FiRepeat,
  FiShuffle,
  FiTrash2,
  FiUpload,
  FiZap,
} from "react-icons/fi";
import {
  formatCompact,
  SAMPLE_LEFT,
  SAMPLE_RIGHT,
  type DiffResult,
  type DiffStatus,
} from "@/lib/jsonDiff";
import type { WorkerResponse } from "@/lib/jsonDiff.worker";

type FilterTab = "all" | DiffStatus;

const PAGE_SIZE = 100;
const DEBOUNCE_MS = 220;
const ANIMATION_ROW_LIMIT = 120;

const STATUS_META: Record<
  DiffStatus,
  {
    label: string;
    badge: string;
    row: string;
    icon: typeof FiCheckCircle;
  }
> = {
  matched: {
    label: "Matched",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    row: "border-slate-800/70 bg-slate-900/40",
    icon: FiCheckCircle,
  },
  added: {
    label: "Added",
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    row: "border-sky-500/25 bg-sky-500/5",
    icon: FiPlusCircle,
  },
  removed: {
    label: "Removed",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    row: "border-rose-500/25 bg-rose-500/5",
    icon: FiMinusCircle,
  },
  modified: {
    label: "Modified",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    row: "border-amber-500/25 bg-amber-500/5",
    icon: FiEdit3,
  },
};

export default function HomePage() {
  const [leftText, setLeftText] = useState(SAMPLE_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_RIGHT);
  const [ignoreOrder, setIgnoreOrder] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copiedSide, setCopiedSide] = useState<"left" | "right" | null>(null);

  // Worker-computed comparison state
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null);
  const [leftError, setLeftError] = useState<string | null>(null);
  const [rightError, setRightError] = useState<string | null>(null);
  const [leftTopEntries, setLeftTopEntries] = useState(0);
  const [rightTopEntries, setRightTopEntries] = useState(0);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const rightFileRef = useRef<HTMLInputElement>(null);

  // Initialize Web Worker once
  useEffect(() => {
    const worker = new Worker(
      new URL("../lib/jsonDiff.worker.ts", import.meta.url)
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      if (data.id !== requestIdRef.current) return; // Ignore stale results
      setLeftError(data.leftError);
      setRightError(data.rightError);
      setDiffResult(data.result);
      setLeftTopEntries(data.leftTopEntries);
      setRightTopEntries(data.rightTopEntries);
      setDurationMs(data.durationMs);
      setIsComparing(false);
      setVisibleCount(PAGE_SIZE);
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Debounced dispatch to Web Worker
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    setIsComparing(true);
    const timer = window.setTimeout(() => {
      const id = ++requestIdRef.current;
      worker.postMessage({
        id,
        leftText,
        rightText,
        ignoreOrder,
      });
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [leftText, rightText, ignoreOrder]);

  const filteredEntries = useMemo(() => {
    if (!diffResult) return [];
    if (activeFilter === "all") return diffResult.entries;
    return diffResult.entries.filter((e) => e.status === activeFilter);
  }, [diffResult, activeFilter]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  const shouldAnimateRows = filteredEntries.length <= ANIMATION_ROW_LIMIT;

  const handleFileUpload = (
    file: File | undefined,
    side: "left" | "right"
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (side === "left") setLeftText(content);
      else setRightText(content);
    };
    reader.readAsText(file);
  };

  const handleFormat = (side: "left" | "right") => {
    const raw = side === "left" ? leftText : rightText;
    try {
      const formatted = JSON.stringify(JSON.parse(raw), null, 2);
      if (side === "left") setLeftText(formatted);
      else setRightText(formatted);
    } catch {
      // Ignore invalid JSON
    }
  };

  const handleCopy = async (side: "left" | "right") => {
    const text = side === "left" ? leftText : rightText;
    await navigator.clipboard.writeText(text);
    setCopiedSide(side);
    setTimeout(() => setCopiedSide(null), 1500);
  };

  const handleSwap = () => {
    setLeftText(rightText);
    setRightText(leftText);
  };

  const handleLoadSample = () => {
    setLeftText(SAMPLE_LEFT);
    setRightText(SAMPLE_RIGHT);
    setActiveFilter("all");
  };

  const handleClear = () => {
    setLeftText("");
    setRightText("");
    setActiveFilter("all");
  };

  const handleFilterChange = (tab: FilterTab) => {
    setActiveFilter(tab);
    setVisibleCount(PAGE_SIZE);
  };

  const filterTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: diffResult?.entries.length ?? 0 },
    { id: "matched", label: "Matched", count: diffResult?.summary.matched ?? 0 },
    { id: "added", label: "Added", count: diffResult?.summary.added ?? 0 },
    { id: "removed", label: "Removed", count: diffResult?.summary.removed ?? 0 },
    {
      id: "modified",
      label: "Modified",
      count: diffResult?.summary.modified ?? 0,
    },
  ];

  const remainingCount = filteredEntries.length - visibleEntries.length;

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#0b0d12]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20">
              <FiCode className="h-5 w-5" />
            </div>
            <div className="select-none">
              <h1 className="text-lg font-semibold tracking-tight text-white">
                JSON Compare
              </h1>
              <p className="text-xs text-slate-400">
                Compare two JSON files by position or entries only
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 select-none">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleLoadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              <FiCode className="h-3.5 w-3.5" />
              Sample
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleSwap}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              <FiRepeat className="h-3.5 w-3.5" />
              Swap
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleClear}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
              Clear
            </motion.button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Toggle Bar */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:px-6"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <FiShuffle className="h-4 w-4" />
            </div>
            <div className="select-none">
              <h2 className="text-sm font-semibold text-white">
                Ignore Position (Entries Only)
              </h2>
              <p className="text-xs text-slate-400">
                {ignoreOrder
                  ? "Enabled: Matches object keys and array entries regardless of order or index."
                  : "Disabled: Strict comparison including exact key order and array positions."}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ignoreOrder}
            onClick={() => setIgnoreOrder((prev) => !prev)}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors ${
              ignoreOrder
                ? "border-indigo-400/50 bg-indigo-600"
                : "border-slate-600 bg-slate-800"
            }`}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className={`h-5 w-5 rounded-full bg-white shadow-sm ${
                ignoreOrder ? "ml-auto" : "mr-auto"
              }`}
            />
          </button>
        </motion.section>

        {/* Dual Editors */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(["left", "right"] as const).map((side) => {
            const isLeft = side === "left";
            const text = isLeft ? leftText : rightText;
            const error = isLeft ? leftError : rightError;
            const topEntries = isLeft ? leftTopEntries : rightTopEntries;
            const fileRef = isLeft ? leftFileRef : rightFileRef;
            const title = isLeft ? "JSON A (Source)" : "JSON B (Target)";

            return (
              <motion.div
                key={side}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: isLeft ? 0.05 : 0.1 }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files[0], side);
                }}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/90 px-4 py-2.5 select-none">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        isLeft ? "bg-indigo-400" : "bg-cyan-400"
                      }`}
                    />
                    <span className="text-sm font-medium text-slate-200">
                      {title}
                    </span>
                    {!error && topEntries > 0 && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                        {topEntries.toLocaleString()} top entries
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        handleFileUpload(e.target.files?.[0], side);
                        e.target.value = "";
                      }}
                    />
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      title="Upload JSON file"
                    >
                      <FiUpload className="h-3.5 w-3.5" />
                      Upload
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => handleFormat(side)}
                      disabled={Boolean(error) || !text.trim()}
                      className="cursor-pointer rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Format
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => handleCopy(side)}
                      disabled={!text}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiCopy className="h-3.5 w-3.5" />
                      {copiedSide === side ? "Copied" : "Copy"}
                    </motion.button>
                  </div>
                </div>

                <textarea
                  value={text}
                  onChange={(e) =>
                    isLeft
                      ? setLeftText(e.target.value)
                      : setRightText(e.target.value)
                  }
                  placeholder="Paste JSON here or drag & drop a .json file..."
                  spellCheck={false}
                  className="h-72 w-full resize-y bg-[#0d1017] p-4 font-mono text-xs leading-relaxed text-slate-200 placeholder-slate-600 focus:outline-none"
                />

                {error && text.trim().length > 0 && (
                  <div className="flex items-center gap-2 border-t border-rose-500/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
                    <FiAlertCircle className="h-4 w-4 shrink-0" />
                    <span className="truncate">{error}</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </section>

        {/* Summary & Results */}
        <AnimatePresence mode="wait">
          {diffResult ? (
            <motion.section
              key="results"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              {/* Overall Banner */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 ${
                  diffResult.summary.isIdentical
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-200"
                }`}
              >
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  {isComparing ? (
                    <>
                      <FiLoader className="h-4 w-4 animate-spin text-indigo-400" />
                      Comparing in background worker...
                    </>
                  ) : diffResult.summary.isIdentical ? (
                    <>
                      <FiCheckCircle className="h-5 w-5 text-emerald-400" />
                      Both JSON files have identical entries
                      {ignoreOrder ? " (order ignored)." : "."}
                    </>
                  ) : (
                    <>
                      <FiAlertCircle className="h-5 w-5 text-amber-400" />
                      Found{" "}
                      {(
                        diffResult.summary.added +
                        diffResult.summary.removed +
                        diffResult.summary.modified
                      ).toLocaleString()}{" "}
                      difference
                      {diffResult.summary.added +
                        diffResult.summary.removed +
                        diffResult.summary.modified ===
                      1
                        ? ""
                        : "s"}{" "}
                      between JSON A and JSON B.
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 select-none">
                  {durationMs !== null && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                      <FiZap className="h-3 w-3" />
                      {durationMs} ms (Web Worker)
                    </span>
                  )}
                  <span className="rounded-full border border-slate-700 bg-slate-950/60 px-3 py-1 text-xs text-slate-300">
                    Mode: {ignoreOrder ? "Entries Only" : "Strict Position"}
                  </span>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 select-none">
                <div className="flex flex-wrap items-center gap-2">
                  {filterTabs.map((tab) => {
                    const isActive = activeFilter === tab.id;
                    return (
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        key={tab.id}
                        type="button"
                        onClick={() => handleFilterChange(tab.id)}
                        className={`relative cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? "text-white"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeFilterPill"
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-lg border border-indigo-500/40 bg-indigo-500/20"
                          />
                        )}
                        <span className="relative flex items-center gap-1.5">
                          {tab.label}
                          <span className="rounded bg-slate-950/50 px-1.5 py-0.5 text-[10px] text-slate-300">
                            {tab.count.toLocaleString()}
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {filteredEntries.length > PAGE_SIZE && (
                  <span className="text-xs text-slate-400">
                    Showing {visibleEntries.length.toLocaleString()} of{" "}
                    {filteredEntries.length.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Diff Entries List */}
              <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/40">
                <div className="hidden select-none grid-cols-12 gap-4 border-b border-slate-800 bg-slate-900/80 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 md:grid">
                  <div className="col-span-3">Path</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-3">JSON A</div>
                  <div className="col-span-1 text-center"></div>
                  <div className="col-span-3">JSON B</div>
                </div>

                {visibleEntries.length === 0 ? (
                  <div className="px-4 py-10 text-center text-sm text-slate-400">
                    No entries match the selected filter.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/60">
                    {visibleEntries.map((entry) => {
                      const meta = STATUS_META[entry.status];
                      const Icon = meta.icon;
                      const RowComponent = shouldAnimateRows ? motion.div : "div";
                      const animProps = shouldAnimateRows
                        ? {
                            initial: { opacity: 0, y: 6 },
                            animate: { opacity: 1, y: 0 },
                            transition: { duration: 0.16 },
                          }
                        : {};

                      return (
                        <RowComponent
                          key={entry.id}
                          {...animProps}
                          className={`grid grid-cols-1 items-start gap-2 px-4 py-3 text-xs md:grid-cols-12 md:items-center md:gap-4 ${meta.row}`}
                        >
                          <div className="col-span-3 break-all font-mono text-slate-200">
                            {entry.path}
                          </div>

                          <div className="col-span-2 select-none">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                            >
                              <Icon className="h-3 w-3" />
                              {meta.label}
                            </span>
                          </div>

                          <div className="col-span-3 break-all rounded-md bg-slate-950/60 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
                            {formatCompact(entry.leftValue)}
                          </div>

                          <div className="col-span-1 hidden justify-center text-slate-600 md:flex">
                            <FiArrowRight className="h-3.5 w-3.5" />
                          </div>

                          <div className="col-span-3 break-all rounded-md bg-slate-950/60 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
                            {formatCompact(entry.rightValue)}
                          </div>
                        </RowComponent>
                      );
                    })}
                  </div>
                )}

                {remainingCount > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-800/80 bg-slate-900/60 p-3 select-none">
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() =>
                        setVisibleCount((prev) => prev + PAGE_SIZE)
                      }
                      className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                    >
                      Show {Math.min(PAGE_SIZE, remainingCount)} more (
                      {remainingCount.toLocaleString()} remaining)
                    </motion.button>
                    {remainingCount > PAGE_SIZE && (
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setVisibleCount(filteredEntries.length)}
                        className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-slate-400 transition-colors hover:text-slate-200"
                      >
                        Show all
                      </motion.button>
                    )}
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
              className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center text-sm text-slate-400"
            >
              {isComparing
                ? "Parsing and comparing JSON in background worker..."
                : "Provide valid JSON in both panels to view the comparison results."}
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
