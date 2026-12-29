"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_LEFT, SAMPLE_RIGHT, type DiffResult } from "@/lib/jsonDiff";
import type { WorkerResponse } from "@/lib/jsonDiff.worker";
import ArchBackground from "@/components/ArchBackground";
import Header from "@/components/Header";
import HeroControls from "@/components/HeroControls";
import JsonEditorPanel from "@/components/JsonEditorPanel";
import DiffLedger, { type FilterTab } from "@/components/DiffLedger";

const PAGE_SIZE = 100;
const DEBOUNCE_MS = 220;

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
    await navigator.clipboard.writeText(side === "left" ? leftText : rightText);
    setCopiedSide(side);
    setTimeout(() => setCopiedSide(null), 1400);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#101418] text-[#e6edf3]">
      <ArchBackground />

      <Header
        onLoadSample={() => {
          setLeftText(SAMPLE_LEFT);
          setRightText(SAMPLE_RIGHT);
          setActiveFilter("all");
        }}
        onSwap={() => {
          setLeftText(rightText);
          setRightText(leftText);
        }}
        onClear={() => {
          setLeftText("");
          setRightText("");
          setActiveFilter("all");
        }}
      />

      <main className="relative z-10 mx-auto max-w-[1380px] px-4 pb-20 pt-8 sm:px-8 sm:pt-12">
        <HeroControls
          ignoreOrder={ignoreOrder}
          onToggleIgnoreOrder={() => setIgnoreOrder((prev) => !prev)}
        />

        <section className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-px lg:border lg:border-[#2b3540] lg:bg-[#2b3540]">
          <div className="border border-[#2b3540] lg:border-0">
            <JsonEditorPanel
              label="A: Source"
              value={leftText}
              error={leftError}
              topEntries={leftTopEntries}
              copied={copiedSide === "left"}
              onChange={setLeftText}
              onFormat={() => handleFormat("left")}
              onCopy={() => handleCopy("left")}
              onFileUpload={(file) => handleFileUpload(file, "left")}
            />
          </div>

          <div className="flex items-center gap-3 select-none lg:hidden" aria-hidden="true">
            <span className="h-px flex-1 bg-[#2b3540]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8b9aa8]">
              vs
            </span>
            <span className="h-px flex-1 bg-[#2b3540]" />
          </div>

          <div className="border border-[#2b3540] lg:border-0">
            <JsonEditorPanel
              label="B: Target"
              value={rightText}
              error={rightError}
              topEntries={rightTopEntries}
              copied={copiedSide === "right"}
              onChange={setRightText}
              onFormat={() => handleFormat("right")}
              onCopy={() => handleCopy("right")}
              onFileUpload={(file) => handleFileUpload(file, "right")}
            />
          </div>
        </section>

        <DiffLedger
          diffResult={diffResult}
          filteredEntries={filteredEntries}
          visibleEntries={visibleEntries}
          activeFilter={activeFilter}
          ignoreOrder={ignoreOrder}
          isComparing={isComparing}
          durationMs={durationMs}
          onFilterChange={(tab) => {
            setActiveFilter(tab);
            setVisibleCount(PAGE_SIZE);
          }}
          onLoadMore={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          onShowAll={() => setVisibleCount(filteredEntries.length)}
        />
      </main>
    </div>
  );
}
