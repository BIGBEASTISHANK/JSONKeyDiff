"use client";

import { motion } from "framer-motion";
import { FiRepeat, FiTrash2 } from "react-icons/fi";

interface HeaderProps {
  onLoadSample: () => void;
  onSwap: () => void;
  onClear: () => void;
}

export default function Header({ onLoadSample, onSwap, onClear }: HeaderProps) {
  return (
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
            onClick={onLoadSample}
            className="cursor-pointer transition-colors hover:text-[#38bdf8]"
          >
            Sample
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onSwap}
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#38bdf8]"
          >
            <FiRepeat className="h-3 w-3" />
            Swap
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onClear}
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-rose-300"
          >
            <FiTrash2 className="h-3 w-3" />
            Clear
          </motion.button>
        </div>
      </div>
    </header>
  );
}
