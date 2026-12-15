"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Code,
  Columns2,
  Download,
  ExternalLink,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import type { TrackArtifact, TrackId } from "@/lib/types";

type ViewMode = "single" | "split" | "code";
type DeviceMode = "desktop" | "mobile";

interface PreviewStageProps {
  projectId: string;
  selectedTrack: TrackId;
  onSelectTrack: (t: TrackId) => void;
  trackA: TrackArtifact | null;
  trackB: TrackArtifact | null;
  isRunning: boolean;
}

export function PreviewStage({
  projectId,
  selectedTrack,
  onSelectTrack,
  trackA,
  trackB,
  isRunning,
}: PreviewStageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [device, setDevice] = useState<DeviceMode>("desktop");
  const [refreshNonce, setRefreshNonce] = useState(1);

  const activeArtifact = selectedTrack === "B" ? trackB : trackA;
  const bothReady = Boolean(trackA?.html && trackB?.html);

  const previewUrl = (track: TrackId) =>
    `/api/apps/${encodeURIComponent(projectId)}/preview?track=${track}&v=${refreshNonce}`;

  return (
    <section className="flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border border-borderSubtle bg-surface">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderSubtle bg-elevated/70 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectTrack("A");
              if (viewMode === "split") setViewMode("single");
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode !== "split" && selectedTrack === "A"
                ? "bg-mint text-canvas"
                : "bg-canvas text-slate-300 hover:text-white"
            }`}
          >
            Track A · 效率派
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectTrack("B");
              if (viewMode === "split") setViewMode("single");
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode !== "split" && selectedTrack === "B"
                ? "bg-amberSignal text-canvas"
                : "bg-canvas text-slate-300 hover:text-white"
            }`}
          >
            Track B · 体验派
          </button>

          <button
            type="button"
            disabled={!bothReady}
            onClick={() =>
              setViewMode((m) => (m === "split" ? "single" : "split"))
            }
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-40 ${
              viewMode === "split"
                ? "bg-skyDemo text-canvas"
                : "bg-canvas text-slate-300 hover:text-white"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            双栏对比
          </button>

          <button
            type="button"
            disabled={!activeArtifact?.html}
            onClick={() =>
              setViewMode((m) => (m === "code" ? "single" : "code"))
            }
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-40 ${
              viewMode === "code"
                ? "bg-slate-200 text-canvas"
                : "bg-canvas text-slate-300 hover:text-white"
            }`}
          >
            <Code className="h-3.5 w-3.5" />
            HTML 源码
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {viewMode === "single" && (
            <div className="hidden items-center rounded-lg border border-borderSubtle bg-canvas p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={`rounded-md p-1 ${
                  device === "desktop"
                    ? "bg-elevated text-white"
                    : "text-slate-500 hover:text-slate-300"
                }`}
                title="桌面视图"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                className={`rounded-md p-1 ${
                  device === "mobile"
                    ? "bg-elevated text-white"
                    : "text-slate-500 hover:text-slate-300"
                }`}
                title="手机窄屏视图"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setRefreshNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            title="重新加载预览，验证应用数据持久化是否生效"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            刷新预览
          </button>

          <a
            href={`/api/apps/${encodeURIComponent(projectId)}/export?track=${selectedTrack}`}
            className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            title="下载离线可双击运行的单文件 HTML"
          >
            <Download className="h-3.5 w-3.5" />
            导出 .html
          </a>

          <Link
            href={`/share/${projectId}?track=${selectedTrack}`}
            target="_blank"
            className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            分享页
          </Link>
        </div>
      </div>

      {/* Preview Body */}
      <div className="relative flex flex-1 items-center justify-center bg-[#06080b] p-2 sm:p-3">
        {!activeArtifact?.html ? (
          <div className="flex flex-col items-center gap-3 text-center text-slate-400">
            <Loader2
              className={`h-7 w-7 text-amberSignal ${isRunning ? "animate-spin" : ""}`}
            />
            <div className="text-sm font-medium text-slate-200">
              {isRunning
                ? `Track ${selectedTrack} 正在赛马编码中…`
                : "等待生成可运行应用"}
            </div>
            <p className="max-w-sm text-xs text-slate-500">
              双路 Agent 正在根据 Iris 的 PRD 并行构建各自方案，完成后将自动在此处渲染可交互预览。
            </p>
          </div>
        ) : viewMode === "code" ? (
          <pre className="h-[580px] w-full overflow-auto rounded-lg border border-borderSubtle bg-canvas p-4 font-mono text-xs leading-relaxed text-slate-300 scrollbar-thin">
            {activeArtifact.html}
          </pre>
        ) : viewMode === "split" ? (
          <div className="grid h-[620px] w-full grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-lg border border-mint/40 bg-white">
              <div className="flex items-center justify-between bg-canvas px-3 py-1.5 text-[11px] font-semibold text-mint">
                <span>Track A · Nova（效率工作台派）</span>
                <span className="font-mono text-slate-400">
                  {(trackA!.bytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <iframe
                key={`split-a-${refreshNonce}`}
                src={previewUrl("A")}
                title="Track A 预览"
                className="h-full w-full flex-1 bg-white"
              />
            </div>
            <div className="flex flex-col overflow-hidden rounded-lg border border-amberSignal/40 bg-white">
              <div className="flex items-center justify-between bg-canvas px-3 py-1.5 text-[11px] font-semibold text-amberSignal">
                <span>Track B · Kael（精致体验派）</span>
                <span className="font-mono text-slate-400">
                  {(trackB!.bytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <iframe
                key={`split-b-${refreshNonce}`}
                src={previewUrl("B")}
                title="Track B 预览"
                className="h-full w-full flex-1 bg-white"
              />
            </div>
          </div>
        ) : (
          <div
            className={`h-[620px] overflow-hidden rounded-lg border border-borderSubtle bg-white shadow-2xl transition-all duration-200 ${
              device === "mobile" ? "w-[390px] max-w-full" : "w-full"
            }`}
          >
            <iframe
              key={`single-${selectedTrack}-${refreshNonce}`}
              src={previewUrl(selectedTrack)}
              title={`Track ${selectedTrack} 实时应用预览`}
              className="h-full w-full bg-white"
            />
          </div>
        )}
      </div>
    </section>
  );
}
