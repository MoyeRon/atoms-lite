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
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            style={{ backgroundColor: "var(--track-b-soft)" }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-trackB"
          >
            <Trophy className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-ink">
                Vero 赛马评审：推荐 Track {judge.winner}
              </span>
              <button
                type="button"
                onClick={() => onSelectTrack("A")}
                style={
                  selectedTrack === "A"
                    ? { backgroundColor: "var(--track-a-soft)" }
                    : undefined
                }
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold transition ${
                  selectedTrack === "A"
                    ? "text-trackA ring-1 ring-trackA/50"
                    : "bg-elevated text-muted hover:text-ink"
                }`}
              >
                Track A: {judge.trackA.total}分
              </button>
              <button
                type="button"
                onClick={() => onSelectTrack("B")}
                style={
                  selectedTrack === "B"
                    ? { backgroundColor: "var(--track-b-soft)" }
                    : undefined
                }
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold transition ${
                  selectedTrack === "B"
                    ? "text-trackB ring-1 ring-trackB/50"
                    : "bg-elevated text-muted hover:text-ink"
                }`}
              >
                Track B: {judge.trackB.total}分
              </button>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted">{judge.verdict}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-elevated px-2.5 py-1 text-xs font-medium text-ink hover:border-lineStrong"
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
        <div className="mt-3 grid gap-4 border-t border-line pt-3 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-ink">
              四维对比打分（每项满分 25）
            </div>
            {DIMS.map((d) => {
              const a = judge.trackA[d.key];
              const b = judge.trackB[d.key];
              return (
                <div key={d.key} className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-muted">
                    <span>{d.label}</span>
                    <span className="font-mono">
                      A {a} / B {b}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full bg-trackA"
                        style={{ width: `${(a / 25) * 100}%` }}
                      />
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full bg-trackB"
                        style={{ width: `${(b / 25) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-ink">
              Track {selectedTrack} 静态 QA 质检清单
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {activeQa?.checks.map((c) => (
                <div
                  key={c.id}
                  title={c.detail}
                  style={{
                    backgroundColor: c.passed
                      ? "var(--ok-soft)"
                      : "var(--danger-soft)",
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                    c.passed
                      ? "border-ok/30 text-ok"
                      : "border-danger/30 text-danger"
                  }`}
                >
                  {c.passed ? (
                    <Check className="h-3 w-3 shrink-0" />
                  ) : (
                    <X className="h-3 w-3 shrink-0" />
                  )}
                  <span className="truncate font-medium">{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
