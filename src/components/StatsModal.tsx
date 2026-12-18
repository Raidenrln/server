"use client";

import { useEffect, useState } from "react";
import {
  STAT_CARDS,
  STAT_CATEGORY_COLOR,
  STAT_CATEGORY_LABEL,
  formatPlaytime,
  formatDistance,
  formatCount,
  topEntries,
  movementBreakdown,
  type RawStats,
  type DistanceUnit,
} from "../lib/stats";

interface Props {
  statId: string;
  stats: RawStats;
  onClose: () => void;
}

const StatsModal = ({ statId, stats, onClose }: Props) => {
  const def = STAT_CARDS.find((c) => c.id === statId);
  const [unit, setUnit] = useState<DistanceUnit>("km");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!def) return null;

  const accent = STAT_CATEGORY_COLOR[def.category];
  const rawValue = def.getValue(stats);
  const isDistance = def.kind === "distance";
  const displayValue =
    def.kind === "time" ? formatPlaytime(rawValue) : isDistance ? formatDistance(rawValue, unit) : formatCount(rawValue);

  const breakdown =
    def.id === "distance"
      ? movementBreakdown(stats["minecraft:custom"])
      : def.breakdownSource
        ? topEntries(stats[def.breakdownSource])
        : [];

  const breakdownMax = breakdown.reduce((m, e) => Math.max(m, e.value), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-(--panel) border-2 border-(--border-light) shadow-2xl"
        style={{ boxShadow: `0 0 0 1px ${accent}33 inset` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 p-5 border-b border-(--border)">
          <div
            className="h-12 w-12 flex-none border-2 border-black flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${accent}, var(--gold-dim))`, color: "#1a1420" }}
          >
            <def.icon className="h-6 w-6" />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="font-pixel text-[13px] leading-snug text-(--text)">{def.title}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span
                className="text-[10px] uppercase tracking-wide font-mono border px-1.5 py-0.5"
                style={{ color: accent, borderColor: accent }}
              >
                {STAT_CATEGORY_LABEL[def.category]}
              </span>
            </div>
          </div>

          <button onClick={onClose} className="text-(--text-dim) hover:text-(--text) text-lg leading-none px-1" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto [&::-webkit-scrollbar]:hidden">
          <p className="text-sm text-(--text-muted) leading-relaxed">{def.description}</p>

          <div
            className="mt-4 border border-(--border-light) px-4 py-3 flex items-center justify-between"
            style={{ background: "var(--panel-raised)" }}
          >
            <div>
              <span className="font-pixel text-[10px] text-(--text-muted)">Total</span>
              <div className="font-mono text-xl mt-1" style={{ color: accent }}>
                {displayValue}
              </div>
            </div>

            {isDistance && (
              <div className="flex border border-(--border-light) overflow-hidden">
                {(["blocks", "km"] as DistanceUnit[]).map((u) => (
                  <button
                    key={u}
                    onClick={() => setUnit(u)}
                    className="text-[10px] font-mono px-2.5 py-1.5"
                    style={{
                      background: unit === u ? "var(--panel)" : "transparent",
                      color: unit === u ? "var(--gold)" : "var(--text-dim)",
                    }}
                  >
                    {u === "km" ? "km" : "blk"}
                  </button>
                ))}
              </div>
            )}
          </div>

          {breakdown.length > 0 && (
            <div className="mt-5">
              <span className="font-pixel text-[10px] text-(--text-muted)">Breakdown</span>
              <div className="mt-2 flex flex-col gap-1.5">
                {breakdown.map((entry) => (
                  <div key={entry.key} className="flex items-center gap-2">
                    <span className="text-[11px] text-(--text-muted) w-1/2 truncate">{entry.label}</span>
                    <div className="flex-1 h-2 bg-black border border-black">
                      <div
                        className="h-full"
                        style={{
                          width: breakdownMax > 0 ? `${(entry.value / breakdownMax) * 100}%` : "0%",
                          background: accent,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-(--text) w-16 text-right">
                      {def.id === "distance" ? formatDistance(entry.value, unit) : formatCount(entry.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatsModal;