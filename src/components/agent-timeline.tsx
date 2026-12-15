"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  FileText,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type {
  AgentLogEntry,
  PrdSpec,
  RuntimeMode,
  TrackArtifact,
  TrackId,
} from "@/lib/types";

export interface TrackLiveProgress {
  status: "pending" | "running" | "done" | "error";
  bytes: number;
  elapsedMs: number;
  phase: string;
  mode: RuntimeMode;
}

interface AgentTimelineProps {
  prd: PrdSpec | null;
  pmStage: "pending" | "running" | "done";
  raceStage: "pending" | "running" | "done";
  judgeStage: "pending" | "running" | "done";
  trackA: TrackArtifact | null;
  trackB: TrackArtifact | null;
  trackAProgress: TrackLiveProgress;
  trackBProgress: TrackLiveProgress;
  winnerTrack: TrackId | null;
  selectedTrack: TrackId;
  onSelectTrack: (t: TrackId) => void;
  logs: AgentLogEntry[];
}

function StageDot({ state }: { state: "pending" | "running" | "done" }) {
  if (state === "done") {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-mint" />;
  }
  if (state === "running") {
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amberSignal" />;
  }
  return (
    <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-600 bg-slate-800" />
  );
}

function TrackRaceCard({
  track,
  agentName,
  styleLabel,
  progress,
  artifact,
  isWinner,
  isSelected,
  onSelect,
}: {
  track: TrackId;
  agentName: string;
  styleLabel: string;
  progress: TrackLiveProgress;
  artifact: TrackArtifact | null;
  isWinner: boolean;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const status = artifact?.status === "done" ? "done" : progress.status;
  const bytes = artifact?.bytes ?? progress.bytes;
  const elapsedMs = artifact?.durationMs ?? progress.elapsedMs;
  const accentBorder = isSelected
    ? track === "A"
      ? "border-mint/70 bg-mint/5"
      : "border-amberSignal/70 bg-amberSignal/5"
    : "border-borderSubtle bg-canvas/70 hover:border-slate-600";

  const pct =
    status === "done"
      ? 100
      : status === "running"
        ? Math.min(92, Math.max(12, Math.round((bytes / 14000) * 100)))
        : 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-xl border p-3 text-left transition ${accentBorder}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={
              track === "A"
                ? "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold bg-mint/15 text-mint"
                : "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold bg-amberSignal/15 text-amberSignal"
            }
          >
            TRACK {track}
          </span>
          <span className="text-xs font-semibold text-white">{agentName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {isWinner && (
            <span className="rounded-full bg-amberSignal/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-amberSignal">
              胜出
            </span>
          )}
          <StageDot
            state={
              status === "done" ? "done" : status === "running" ? "running" : "pending"
            }
          />
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
        <span>{styleLabel}</span>
        <span className="font-mono">
          {bytes > 0 ? `${(bytes / 1024).toFixed(1)} KB` : "等待字节"} ·{" "}
          {(elapsedMs / 1000).toFixed(1)}s
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            track === "A" ? "bg-mint" : "bg-amberSignal"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[11px]">
        <span className="truncate text-slate-400">
          {status === "done"
            ? artifact?.qa?.passed
              ? "静态 QA 6/6 通过 · 点击预览"
              : "已就绪 · 点击预览"
            : status === "running"
              ? progress.phase
              : "排队起跑"}
        </span>
        <span className="font-mono text-[10px] uppercase text-slate-500">
          {artifact?.mode ?? progress.mode}
        </span>
      </div>
    </button>
  );
}

export function AgentTimeline({
  prd,
  pmStage,
  raceStage,
  judgeStage,
  trackA,
  trackB,
  trackAProgress,
  trackBProgress,
  winnerTrack,
  selectedTrack,
  onSelectTrack,
  logs,
}: AgentTimelineProps) {
  const [prdOpen, setPrdOpen] = useState(true);

  return (
    <aside className="flex h-full flex-col gap-3 overflow-y-auto pr-1 scrollbar-thin">
      {/* Stage 1: Iris PM */}
      <section className="rounded-xl border border-borderSubtle bg-surface p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StageDot state={pmStage} />
            <FileText className="h-3.5 w-3.5 text-skyDemo" />
            <span className="text-xs font-bold text-white">
              Stage 1 · Iris（产品研究员）
            </span>
          </div>
          {prd && (
            <button
              type="button"
              onClick={() => setPrdOpen((v) => !v)}
              className="text-slate-400 hover:text-white"
              aria-label="展开或收起 PRD"
            >
              {prdOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {prd ? (
          prdOpen && (
            <div className="mt-2.5 space-y-2 border-t border-borderSubtle pt-2.5 text-xs">
              <div className="font-semibold text-slate-100">{prd.title}</div>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {prd.problem}
              </p>
              <div className="flex flex-wrap gap-1">
                {prd.coreFeatures.map((f, i) => (
                  <span
                    key={i}
                    className="rounded border border-borderSubtle bg-canvas px-2 py-0.5 text-[10px] text-slate-300"
                  >
                    {f.title}
                  </span>
                ))}
              </div>
              <div className="rounded-lg border border-skyDemo/20 bg-skyDemo/5 px-2.5 py-1.5 text-[11px] text-sky-200">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ArrowRightLeft className="h-3 w-3" />
                  交接简报：
                </span>
                {prd.handoffNote}
              </div>
            </div>
          )
        ) : (
          <div className="mt-2 text-[11px] text-slate-400">
            正在解析需求痛点与状态契约…
          </div>
        )}
      </section>

      {/* Stage 2: Parallel Race */}
      <section className="rounded-xl border border-borderSubtle bg-surface p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StageDot state={raceStage} />
            <Code2 className="h-3.5 w-3.5 text-amberSignal" />
            <span className="text-xs font-bold text-white">
              Stage 2 · 双路并发赛马
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">2-TRACK</span>
        </div>

        <div className="space-y-2.5">
          <TrackRaceCard
            track="A"
            agentName="Nova · 工程师 A"
            styleLabel="效率工作台派"
            progress={trackAProgress}
            artifact={trackA}
            isWinner={winnerTrack === "A"}
            isSelected={selectedTrack === "A"}
            onSelect={() => onSelectTrack("A")}
          />
          <TrackRaceCard
            track="B"
            agentName="Kael · 工程师 B"
            styleLabel="精致体验派"
            progress={trackBProgress}
            artifact={trackB}
            isWinner={winnerTrack === "B"}
            isSelected={selectedTrack === "B"}
            onSelect={() => onSelectTrack("B")}
          />
        </div>
      </section>

      {/* Stage 3: Vero QA Judge + Logs */}
      <section className="flex min-h-[180px] flex-1 flex-col rounded-xl border border-borderSubtle bg-surface p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StageDot state={judgeStage} />
            <ShieldCheck className="h-3.5 w-3.5 text-mint" />
            <span className="text-xs font-bold text-white">
              Stage 3 · Vero 质检与协作日志
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            {logs.length} 条记录
          </span>
        </div>

        <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
          {logs.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-borderSubtle bg-canvas/80 px-2.5 py-2 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">
                  {item.agentName}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {item.stage}
                </span>
              </div>
              <p
                className={`mt-1 leading-relaxed ${
                  item.kind === "warn"
                    ? "flex items-start gap-1 text-amberSignal"
                    : item.kind === "success"
                      ? "text-emerald-300"
                      : item.kind === "handoff"
                        ? "text-sky-300"
                        : "text-slate-400"
                }`}
              >
                {item.kind === "warn" && (
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                )}
                <span>{item.message}</span>
              </p>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
