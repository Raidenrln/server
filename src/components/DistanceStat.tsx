"use client";

import { useState } from "react";
import { formatDistance, type DistanceUnit } from "../lib/format";

interface Props {
  distanceCm: number;
}

const DistanceStat = ({ distanceCm }: Props) => {
  const [unit, setUnit] = useState<DistanceUnit>("km");

  return (
    <div className="px-3 py-4 flex items-center justify-between border-b border-(--border-light)">
      <span>Distance Traveled</span>
      <div className="flex items-center gap-2">
        <span>{formatDistance(distanceCm, unit)}</span>
        <div className="flex border border-(--border-light) overflow-hidden">
          {(["blocks", "km"] as DistanceUnit[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className="text-[10px] font-mono px-2 py-1"
              style={{
                background: unit === u ? "var(--panel-raised)" : "transparent",
                color: unit === u ? "var(--gold)" : "var(--text-dim)",
              }}
            >
              {u === "km" ? "km" : "blk"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DistanceStat;