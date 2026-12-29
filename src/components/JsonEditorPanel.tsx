"use client";

import { useRef } from "react";
import { FiCopy, FiUpload } from "react-icons/fi";

interface JsonEditorPanelProps {
  label: string;
  value: string;
  error: string | null;
  topEntries: number;
  copied: boolean;
  onChange: (value: string) => void;
  onFormat: () => void;
  onCopy: () => void;
  onFileUpload: (file: File | undefined) => void;
}

export default function JsonEditorPanel({
  label,
  value,
  error,
  topEntries,
  copied,
  onChange,
  onFormat,
  onCopy,
  onFileUpload,
}: JsonEditorPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFileUpload(e.dataTransfer.files[0]);
      }}
      className="glass-panel flex flex-col"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2b3540] bg-[#1a222b]/85 px-5 py-2.5 select-none">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e6edf3]">
            {label}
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
              onFileUpload(e.target.files?.[0]);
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
            onClick={onFormat}
            disabled={Boolean(error) || !value.trim()}
            className="cursor-pointer transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Format
          </button>
          <button
            type="button"
            onClick={onCopy}
            disabled={!value}
            className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FiCopy className="h-3 w-3" />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste JSON or drop a .json file..."
        spellCheck={false}
        className="h-56 w-full resize-y bg-transparent p-4 font-mono text-xs leading-6 text-[#e6edf3] placeholder-slate-500 focus:outline-none sm:h-80 sm:p-5"
      />

      {error && value.trim().length > 0 && (
        <div className="border-t border-rose-500/30 bg-rose-500/10 px-5 py-2 font-mono text-[11px] text-rose-300">
          {error}
        </div>
      )}
    </div>
  );
}
