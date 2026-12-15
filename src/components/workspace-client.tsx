"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, Square, Timer } from "lucide-react";
import { StudioHeader } from "@/components/header";
import {
  AgentTimeline,
  type TrackLiveProgress,
} from "@/components/agent-timeline";
import { JudgeScorecardBanner } from "@/components/judge-scorecard";
import { PreviewStage } from "@/components/preview-stage";
import type {
  AgentLogEntry,
  JudgeScorecard,
  PrdSpec,
  ProjectRecord,
  RuntimeMode,
  SseEvent,
  TrackArtifact,
  TrackId,
} from "@/lib/types";

function initialProgress(artifact: TrackArtifact | null): TrackLiveProgress {
  if (artifact?.status === "done") {
    return {
      status: "done",
      bytes: artifact.bytes,
      elapsedMs: artifact.durationMs,
      phase: "已完成",
      mode: artifact.mode,
    };
  }
  return {
    status: "pending",
    bytes: 0,
    elapsedMs: 0,
    phase: "待命",
    mode: "fallback",
  };
}

export function WorkspaceClient({
  initialProject,
}: {
  initialProject: ProjectRecord;
}) {
  const [title, setTitle] = useState(initialProject.title);
  const [status, setStatus] = useState(initialProject.status);
  const [runtimeMode, setRuntimeMode] = useState<RuntimeMode>(
    initialProject.runtimeMode,
  );
  const [modeReason, setModeReason] = useState<string>("");
  const [prd, setPrd] = useState<PrdSpec | null>(initialProject.prd);
  const [logs, setLogs] = useState<AgentLogEntry[]>(initialProject.logs);
  const [trackA, setTrackA] = useState<TrackArtifact | null>(
    initialProject.trackA,
  );
  const [trackB, setTrackB] = useState<TrackArtifact | null>(
    initialProject.trackB,
  );
  const [judge, setJudge] = useState<JudgeScorecard | null>(
    initialProject.judge,
  );
  const [winnerTrack, setWinnerTrack] = useState<TrackId | null>(
    initialProject.winnerTrack,
  );
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(
    initialProject.selectedTrack || initialProject.winnerTrack || "A",
  );

  const [pmStage, setPmStage] = useState<"pending" | "running" | "done">(
    initialProject.prd ? "done" : "pending",
  );
  const [raceStage, setRaceStage] = useState<"pending" | "running" | "done">(
    initialProject.trackA && initialProject.trackB ? "done" : "pending",
  );
  const [judgeStage, setJudgeStage] = useState<"pending" | "running" | "done">(
    initialProject.judge ? "done" : "pending",
  );

  const [trackAProgress, setTrackAProgress] = useState<TrackLiveProgress>(() =>
    initialProgress(initialProject.trackA),
  );
  const [trackBProgress, setTrackBProgress] = useState<TrackLiveProgress>(() =>
    initialProgress(initialProject.trackB),
  );

  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const startedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const applyEvent = useCallback((ev: SseEvent) => {
    switch (ev.type) {
      case "meta":
        setTitle(ev.title);
        break;
      case "mode":
        setRuntimeMode(ev.mode);
        if (ev.reason) setModeReason(ev.reason);
        break;
      case "stage":
        if (ev.stage === "pm") {
          setPmStage(ev.status === "start" ? "running" : "done");
        } else if (ev.stage === "race") {
          setRaceStage(ev.status === "start" ? "running" : "done");
          if (ev.status === "start") {
            setTrackAProgress((p) => ({
              ...p,
              status: "running",
              phase: "起跑中…",
            }));
            setTrackBProgress((p) => ({
              ...p,
              status: "running",
              phase: "起跑中…",
            }));
          }
        } else if (ev.stage === "judge") {
          setJudgeStage(ev.status === "start" ? "running" : "done");
        }
        break;
      case "log":
        setLogs((prev) =>
          prev.some((x) => x.id === ev.entry.id) ? prev : [...prev, ev.entry],
        );
        break;
      case "prd":
        setPrd(ev.prd);
        setTitle(ev.prd.title);
        setRuntimeMode(ev.mode);
        break;
      case "track:progress":
        if (ev.track === "A") {
          setTrackAProgress({
            status: "running",
            bytes: ev.bytes,
            elapsedMs: ev.elapsedMs,
            phase: ev.phase,
            mode: ev.mode,
          });
        } else {
          setTrackBProgress({
            status: "running",
            bytes: ev.bytes,
            elapsedMs: ev.elapsedMs,
            phase: ev.phase,
            mode: ev.mode,
          });
        }
        break;
      case "track:done":
        if (ev.track === "A") {
          setTrackA(ev.artifact);
          setTrackAProgress(initialProgress(ev.artifact));
        } else {
          setTrackB(ev.artifact);
          setTrackBProgress(initialProgress(ev.artifact));
        }
        break;
      case "judge":
        setJudge(ev.scorecard);
        setWinnerTrack(ev.scorecard.winner);
        setSelectedTrack(ev.scorecard.winner);
        break;
      case "complete":
        setStatus("completed");
        setRuntimeMode(ev.project.runtimeMode);
        setPrd(ev.project.prd);
        setTrackA(ev.project.trackA);
        setTrackB(ev.project.trackB);
        setJudge(ev.project.judge);
        setWinnerTrack(ev.project.winnerTrack);
        setSelectedTrack(
          ev.project.selectedTrack || ev.project.winnerTrack || "A",
        );
        setPmStage("done");
        setRaceStage("done");
        setJudgeStage("done");
        break;
      case "cancelled":
        setStatus("cancelled");
        break;
      case "error":
        setErrorBanner(ev.message);
        setStatus("failed");
        break;
      case "heartbeat":
        break;
    }
  }, []);

  const startRace = useCallback(
    async (rerun: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorBanner(null);
      setStatus("running");
      setElapsedMs(0);

      if (rerun) {
        setPrd(null);
        setLogs([]);
        setTrackA(null);
        setTrackB(null);
        setJudge(null);
        setWinnerTrack(null);
        setPmStage("running");
        setRaceStage("pending");
        setJudgeStage("pending");
        setTrackAProgress(initialProgress(null));
        setTrackBProgress(initialProgress(null));
      }

      const startedAt = Date.now();
      const timerId = setInterval(() => {
        setElapsedMs(Date.now() - startedAt);
      }, 200);

      try {
        const res = await fetch(
          `/api/projects/${encodeURIComponent(initialProject.id)}/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rerun }),
            signal: controller.signal,
          },
        );

        if (!res.ok || !res.body) {
          throw new Error(`服务返回 ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sep: number;
          while ((sep = buffer.indexOf("\n\n")) !== -1) {
            const chunk = buffer.slice(0, sep);
            buffer = buffer.slice(sep + 2);
            const dataLine = chunk
              .split("\n")
              .find((l) => l.startsWith("data:"));
            if (!dataLine) continue;
            try {
              const ev = JSON.parse(dataLine.slice(5).trim()) as SseEvent;
              applyEvent(ev);
            } catch {
              // Ignore malformed SSE frame
            }
          }
        }
      } catch (err) {
        if (controller.signal.aborted) {
          setStatus("cancelled");
        } else {
          setErrorBanner(
            err instanceof Error ? err.message : "流式连接中断，请点击重新赛马",
          );
          setStatus("failed");
        }
      } finally {
        clearInterval(timerId);
      }
    },
    [applyEvent, initialProject.id],
  );

  useEffect(() => {
    if (initialProject.status === "running" && !startedRef.current) {
      startedRef.current = true;
      void startRace(false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [initialProject.status, startRace]);

  function handleSelectTrack(next: TrackId) {
    setSelectedTrack(next);
    fetch(`/api/projects/${encodeURIComponent(initialProject.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedTrack: next }),
    }).catch(() => {});
  }

  function handleCancel() {
    abortRef.current?.abort();
    setStatus("cancelled");
  }

  const modePill =
    runtimeMode === "live"
      ? {
          cls: "border-ok/35 text-ok",
          bg: "var(--ok-soft)",
          label: "LIVE 实时大模型",
        }
      : runtimeMode === "backup"
        ? {
            cls: "border-warn/35 text-warn",
            bg: "var(--warn-soft)",
            label: "BACKUP 备用通道",
          }
        : {
            cls: "border-demo/35 text-demo",
            bg: "var(--demo-soft)",
            label: "DEMO 降级兜底",
          };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <StudioHeader
        rightSlot={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-lineStrong"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回广场
          </Link>
        }
      />

      {/* Telemetry Top Strip */}
      <div className="border-b border-line bg-surface/85 px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-base font-bold text-ink sm:text-lg">
                {title}
              </h1>
              <span
                title={modeReason || "当前生成运行通道"}
                style={{ backgroundColor: modePill.bg }}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${modePill.cls}`}
              >
                {modePill.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-elevated px-2 py-0.5 font-mono text-[11px] text-muted">
                <Timer className="h-3 w-3" />
                {status === "running"
                  ? `${(elapsedMs / 1000).toFixed(1)}s`
                  : status === "completed"
                    ? "已完成"
                    : status === "cancelled"
                      ? "已手动停止"
                      : "已中止"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted">
              原始想法：{initialProject.idea}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {status === "running" ? (
              <button
                type="button"
                onClick={handleCancel}
                style={{ backgroundColor: "var(--danger-soft)" }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:opacity-90"
              >
                <Square className="h-3 w-3 fill-current" />
                停止生成
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startRace(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-btnBg px-3 py-1.5 text-xs font-semibold text-btnInk hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重新赛马
              </button>
            )}
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="mx-auto mt-3 w-full max-w-[1440px] px-4 sm:px-6">
          <div
            style={{ backgroundColor: "var(--danger-soft)" }}
            className="rounded-xl border border-danger/40 px-4 py-2.5 text-xs text-danger"
          >
            {errorBanner}
          </div>
        </div>
      )}

      {/* Main Workspace Grid */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-4 sm:px-6 lg:grid-cols-[360px_1fr]">
        <div className="lg:h-[calc(100vh-148px)]">
          <AgentTimeline
            prd={prd}
            pmStage={pmStage}
            raceStage={raceStage}
            judgeStage={judgeStage}
            trackA={trackA}
            trackB={trackB}
            trackAProgress={trackAProgress}
            trackBProgress={trackBProgress}
            trackAScore={judge?.trackA.total ?? null}
            trackBScore={judge?.trackB.total ?? null}
            winnerTrack={winnerTrack}
            selectedTrack={selectedTrack}
            onSelectTrack={handleSelectTrack}
            logs={logs}
          />
        </div>

        <div className="flex flex-col gap-3">
          <JudgeScorecardBanner
            judge={judge}
            trackA={trackA}
            trackB={trackB}
            selectedTrack={selectedTrack}
            onSelectTrack={handleSelectTrack}
          />

          <PreviewStage
            projectId={initialProject.id}
            selectedTrack={selectedTrack}
            onSelectTrack={handleSelectTrack}
            trackA={trackA}
            trackB={trackB}
            isRunning={status === "running"}
          />
        </div>
      </main>
    </div>
  );
}
