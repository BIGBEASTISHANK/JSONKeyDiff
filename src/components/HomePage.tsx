"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiArrowRight,
  FiCopy,
  FiLoader,
  FiRepeat,
  FiTrash2,
  FiUpload,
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

const STATUS_STYLE: Record<DiffStatus, { label: string; dot: string; text: string }> = {
  matched: { label: "MATCH", dot: "bg-slate-500", text: "text-slate-400" },
  added: { label: "ADDED", dot: "bg-[#38bdf8]", text: "text-[#38bdf8]" },
  removed: { label: "REMOVED", dot: "bg-rose-400", text: "text-rose-300" },
  modified: { label: "MODIFIED", dot: "bg-amber-300", text: "text-amber-200" },
};

export default function HomePage() {
  const [leftText, setLeftText] = useState(SAMPLE_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_RIGHT);
  const [ignoreOrder, setIgnoreOrder] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copiedSide, setCopiedSide] = useState<"left" | "right" | null>(null);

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

  useEffect(() => {
    const worker = new Worker(
      new URL("../lib/jsonDiff.worker.ts", import.meta.url)
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      if (data.id !== requestIdRef.current) return;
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

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    setIsComparing(true);
    const timer = window.setTimeout(() => {
      const id = ++requestIdRef.current;
      worker.postMessage({ id, leftText, rightText, ignoreOrder });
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
  const diffCount = diffResult
    ? diffResult.summary.added +
      diffResult.summary.removed +
      diffResult.summary.modified
    : 0;
  const remainingCount = filteredEntries.length - visibleEntries.length;

  const handleFileUpload = (file: File | undefined, side: "left" | "right") => {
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
    await navigator.clipboard.writeText(side === "left" ? leftText : rightText);
    setCopiedSide(side);
    setTimeout(() => setCopiedSide(null), 1400);
  };

  const filterTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: diffResult?.entries.length ?? 0 },
    { id: "matched", label: "Matched", count: diffResult?.summary.matched ?? 0 },
    { id: "added", label: "Added", count: diffResult?.summary.added ?? 0 },
    { id: "removed", label: "Removed", count: diffResult?.summary.removed ?? 0 },
    { id: "modified", label: "Modified", count: diffResult?.summary.modified ?? 0 },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#101418] text-[#e6edf3]">
      {/* Arch Linux Dark Depth Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div className="absolute -top-44 right-[-8%] h-[520px] w-[720px] rounded-full bg-[#1793d1]/14 blur-[130px]" />
        <div className="absolute bottom-[-18%] left-[-10%] h-[460px] w-[580px] rounded-full bg-[#1793d1]/9 blur-[130px]" />
        <div className="arch-grid absolute inset-0" />
        <svg
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 h-[56vh] w-full opacity-[0.06]"
        >
          <path
            d="M1080 60 C1030 205 968 330 855 545 C938 488 1006 468 1080 468 C1154 468 1222 488 1305 545 C1192 330 1130 205 1080 60 Z"
            fill="#1793d1"
          />
          <line x1="0" y1="545" x2="1440" y2="545" stroke="#1793d1" strokeWidth="1" opacity="0.45" />
        </svg>
      </div>

      {/* Arch Linux Website Masthead */}
      <header className="glass-header sticky top-0 z-20 border-b-[5px] border-[#1793d1]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8 select-none">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xs tracking-[0.2em] text-[#38bdf8]">
              arch
            </span>
            <span className="text-sm font-semibold tracking-[0.06em] uppercase text-white">
              JSON Compare
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.12em] text-slate-300 sm:gap-5 sm:tracking-[0.14em]">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                setLeftText(SAMPLE_LEFT);
                setRightText(SAMPLE_RIGHT);
                setActiveFilter("all");
              }}
              className="cursor-pointer transition-colors hover:text-[#38bdf8]"
            >
              Sample
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                setLeftText(rightText);
                setRightText(leftText);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#38bdf8]"
            >
              <FiRepeat className="h-3 w-3" />
              Swap
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                setLeftText("");
                setRightText("");
                setActiveFilter("all");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-rose-300"
            >
              <FiTrash2 className="h-3 w-3" />
              Clear
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1380px] px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
        {/* Asymmetric Hero + Controls */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 items-end gap-10 border-b border-[#2b3540] pb-9 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 select-none">
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#38bdf8]">
              Simple · Lightweight · Exact
            </p>
            <h1 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#e6edf3] sm:text-5xl lg:text-[50px]">
              Compare payloads by{" "}
              <span className="text-[#38bdf8]">entry</span>, not merely by line.
            </h1>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#2b3540] lg:pl-8">
            <div className="flex items-start justify-between gap-6">
              <div className="select-none">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8b9aa8]">
                  Comparison Mode
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {ignoreOrder
                    ? "Ignoring key order and array positions. Matching entries as sets."
                    : "Strict structural mode. Comparing exact key order and indices."}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={ignoreOrder}
                aria-label="Ignore position and compare entries only"
                onClick={() => setIgnoreOrder((prev) => !prev)}
                className={`relative mt-1 inline-flex h-6 w-12 shrink-0 cursor-pointer items-center border transition-colors ${
                  ignoreOrder
                    ? "border-[#1793d1] bg-[#1793d1]/20"
                    : "border-[#3c4a58] bg-[#141a21]"
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 520, damping: 34 }}
                  className={`h-4 w-4 ${
                    ignoreOrder
                      ? "ml-auto mr-0.5 bg-[#38bdf8]"
                      : "ml-0.5 mr-auto bg-[#6d7f90]"
                  }`}
                />
              </button>
            </div>
          </div>
        </motion.section>

        {/* Dual Workspace */}
        <section className="mt-9 grid grid-cols-1 gap-px border border-[#2b3540] bg-[#2b3540] lg:grid-cols-2">
          {(["left", "right"] as const).map((side) => {
            const isLeft = side === "left";
            const text = isLeft ? leftText : rightText;
            const error = isLeft ? leftError : rightError;
            const topEntries = isLeft ? leftTopEntries : rightTopEntries;
            const fileRef = isLeft ? leftFileRef : rightFileRef;

            return (
              <div
                key={side}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files[0], side);
                }}
                className="glass-panel flex flex-col"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2b3540] bg-[#1a222b]/85 px-5 py-2.5 select-none">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e6edf3]">
                      {isLeft ? "A — Source" : "B — Target"}
                    </span>
                    {!error && topEntries > 0 && (
                      <span className="font-mono text-[10px] text-[#8b9aa8]">
                        {topEntries.toLocaleString()} root
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#38bdf8]">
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
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-white"
                    >
                      <FiUpload className="h-3 w-3" />
                      File
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormat(side)}
                      disabled={Boolean(error) || !text.trim()}
                      className="cursor-pointer transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Format
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(side)}
                      disabled={!text}
                      className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiCopy className="h-3 w-3" />
                      {copiedSide === side ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <textarea
                  value={text}
                  onChange={(e) =>
                    isLeft
                      ? setLeftText(e.target.value)
                      : setRightText(e.target.value)
                  }
                  placeholder="Paste JSON or drop a .json file..."
                  spellCheck={false}
                  className="h-56 w-full resize-y bg-transparent p-4 font-mono text-xs leading-6 text-[#e6edf3] placeholder-slate-500 focus:outline-none sm:h-80 sm:p-5"
                />

                {error && text.trim().length > 0 && (
                  <div className="border-t border-rose-500/30 bg-rose-500/10 px-5 py-2 font-mono text-[11px] text-rose-300">
                    {error}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Diff Ledger */}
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
              {/* Ledger Header */}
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
                        onClick={() => {
                          setActiveFilter(tab.id);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className={`relative cursor-pointer pb-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                          isActive
                            ? "text-[#38bdf8] font-semibold"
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

              {/* Ledger Table */}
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
                        onClick={() =>
                          setVisibleCount((prev) => prev + PAGE_SIZE)
                        }
                        className="cursor-pointer font-semibold text-[#38bdf8] transition-colors hover:text-white"
                      >
                        Load {Math.min(PAGE_SIZE, remainingCount)} more
                      </button>
                      {remainingCount > PAGE_SIZE && (
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleCount(filteredEntries.length)
                          }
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
      </main>
    </div>
  );
}
