"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Code,
  Columns2,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { copyTextWithFallback } from "@/lib/clipboard";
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
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleCopyShareUrl() {
    const url = `${window.location.origin}/share/${encodeURIComponent(projectId)}?track=${selectedTrack}`;
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    }
  }

  const activeArtifact = selectedTrack === "B" ? trackB : trackA;
  const bothReady = Boolean(trackA?.html && trackB?.html);

  const previewUrl = (track: TrackId) =>
    `/api/apps/${encodeURIComponent(projectId)}/preview?track=${track}&v=${refreshNonce}`;

  return (
    <section className="flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-elevated/70 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectTrack("A");
              if (viewMode === "split") setViewMode("single");
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode !== "split" && selectedTrack === "A"
                ? "bg-trackA text-white"
                : "border border-line bg-surface text-muted hover:text-ink"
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
                ? "bg-trackB text-white"
                : "border border-line bg-surface text-muted hover:text-ink"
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
                ? "bg-btnBg text-btnInk"
                : "border border-line bg-surface text-muted hover:text-ink"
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
                ? "bg-btnBg text-btnInk"
                : "border border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            <Code className="h-3.5 w-3.5" />
            HTML 源码
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {viewMode === "single" && (
            <div className="hidden items-center rounded-lg border border-line bg-surface p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={`rounded-md p-1 ${
                  device === "desktop"
                    ? "bg-elevated text-ink"
                    : "text-muted hover:text-ink"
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
                    ? "bg-elevated text-ink"
                    : "text-muted hover:text-ink"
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
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink hover:border-lineStrong"
            title="重新加载预览，验证应用数据持久化是否生效"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            刷新预览
          </button>

          <a
            href={`/api/apps/${encodeURIComponent(projectId)}/export?track=${selectedTrack}`}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink hover:border-lineStrong"
            title="下载离线可双击运行的单文件 HTML"
          >
            <Download className="h-3.5 w-3.5" />
            导出 .html
          </a>

          <button
            type="button"
            onClick={() => void handleCopyShareUrl()}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition ${
              copied
                ? "border-ok/40 text-ok"
                : "border-line bg-surface text-ink hover:border-lineStrong"
            }`}
            title="复制可直接分享给评测人的独立体验链接"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                已复制
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                复制链接
              </>
            )}
          </button>

          <Link
            href={`/share/${projectId}?track=${selectedTrack}`}
            target="_blank"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink hover:border-lineStrong"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            分享页
          </Link>
        </div>
      </div>

      {/* Preview Body */}
      <div className="relative flex flex-1 items-center justify-center bg-stage p-2 sm:p-3">
        {!activeArtifact?.html ? (
          <div className="flex flex-col items-center gap-3 text-center text-muted">
            <Loader2
              className={`h-7 w-7 text-trackB ${isRunning ? "animate-spin" : ""}`}
            />
            <div className="text-sm font-semibold text-ink">
              {isRunning
                ? `Track ${selectedTrack} 正在赛马编码中…`
                : "等待生成可运行应用"}
            </div>
            <p className="max-w-sm text-xs text-muted">
              双路 Agent 正在根据 Iris 的 PRD 并行构建各自方案，完成后将自动在此处渲染可交互预览。
            </p>
          </div>
        ) : viewMode === "code" ? (
          <pre className="h-[580px] w-full overflow-auto rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-ink scrollbar-thin">
            {activeArtifact.html}
          </pre>
        ) : viewMode === "split" ? (
          <div className="grid h-[620px] w-full grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-lg border border-trackA/60 bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-trackA">
                <span>Track A · Nova（效率工作台派）</span>
                <span className="font-mono text-muted">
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
            <div className="flex flex-col overflow-hidden rounded-lg border border-trackB/60 bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-trackB">
                <span>Track B · Kael（精致体验派）</span>
                <span className="font-mono text-muted">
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
            className={`h-[620px] overflow-hidden rounded-lg border border-line bg-white shadow-lg transition-all duration-200 ${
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
