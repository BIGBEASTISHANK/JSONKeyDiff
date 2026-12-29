"use client";

import { motion } from "framer-motion";

interface HeroControlsProps {
  ignoreOrder: boolean;
  onToggleIgnoreOrder: () => void;
}

export default function HeroControls({
  ignoreOrder,
  onToggleIgnoreOrder,
}: HeroControlsProps) {
  return (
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
          Compare payloads by <span className="text-[#38bdf8]">entry</span>, not
          merely by line.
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
            onClick={onToggleIgnoreOrder}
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
  );
}
