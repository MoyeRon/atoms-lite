"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Trophy, X } from "lucide-react";
import type { JudgeScorecard, TrackArtifact, TrackId } from "@/lib/types";

interface JudgeScorecardBannerProps {
  judge: JudgeScorecard | null;
  trackA: TrackArtifact | null;
  trackB: TrackArtifact | null;
  selectedTrack: TrackId;
  onSelectTrack: (t: TrackId) => void;
}

const DIMS = [
  { key: "structure", label: "结构完整" },
  { key: "interactivity", label: "交互深度" },
  { key: "persistence", label: "持久化" },
  { key: "fitAndCraft", label: "视觉契合" },
] as const;

export function JudgeScorecardBanner({
  judge,
  trackA,
  trackB,
  selectedTrack,
  onSelectTrack,
}: JudgeScorecardBannerProps) {
  const [expanded, setExpanded] = useState(false);

  if (!judge) return null;

  const activeQa =
    selectedTrack === "B" ? trackB?.qa : trackA?.qa ?? trackB?.qa;

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amberSignal/15 text-amberSignal">
            <Trophy className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-white">
                Vero 赛马评审：推荐 Track {judge.winner}
              </span>
              <button
                type="button"
                onClick={() => onSelectTrack("A")}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
                  selectedTrack === "A"
                    ? "bg-mint/20 text-mint ring-1 ring-mint/50"
                    : "bg-elevated text-slate-300 hover:text-white"
                }`}
              >
                Track A: {judge.trackA.total}分
              </button>
              <button
                type="button"
                onClick={() => onSelectTrack("B")}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
                  selectedTrack === "B"
                    ? "bg-amberSignal/20 text-amberSignal ring-1 ring-amberSignal/50"
                    : "bg-elevated text-slate-300 hover:text-white"
                }`}
              >
                Track B: {judge.trackB.total}分
              </button>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {judge.verdict}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
        >
          {expanded ? "收起评分细则" : "查看 4 维评分 & QA"}
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 grid gap-4 border-t border-borderSubtle pt-3 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">
              四维对比打分（每项满分 25）
            </div>
            {DIMS.map((d) => {
              const a = judge.trackA[d.key];
              const b = judge.trackB[d.key];
              return (
                <div key={d.key} className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-400">
                    <span>{d.label}</span>
                    <span className="font-mono">
                      A {a} / B {b}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full bg-mint"
                        style={{ width: `${(a / 25) * 100}%` }}
                      />
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full bg-amberSignal"
                        style={{ width: `${(b / 25) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">
              Track {selectedTrack} 静态 QA 质检清单
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {activeQa?.checks.map((c) => (
                <div
                  key={c.id}
                  title={c.detail}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                    c.passed
                      ? "border-mint/25 bg-mint/5 text-emerald-200"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {c.passed ? (
                    <Check className="h-3 w-3 shrink-0 text-mint" />
                  ) : (
                    <X className="h-3 w-3 shrink-0 text-rose-400" />
                  )}
                  <span className="truncate">{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
