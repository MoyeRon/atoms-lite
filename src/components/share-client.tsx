"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Download, Layers, Link2, RefreshCw } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { copyTextWithFallback } from "@/lib/clipboard";
import type { ProjectRecord, TrackId } from "@/lib/types";

export function ShareClient({
  project,
  initialTrack,
}: {
  project: ProjectRecord;
  initialTrack: TrackId;
}) {
  const [track, setTrack] = useState<TrackId>(initialTrack);
  const [nonce, setNonce] = useState(1);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleCopy() {
    const url = `${window.location.origin}/share/${encodeURIComponent(project.id)}?track=${track}`;
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="flex h-screen flex-col bg-canvas text-ink">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            首页
          </Link>
          <span className="text-line">/</span>
          <h1 className="truncate text-sm font-bold text-ink">
            {project.title}
          </h1>
          {project.winnerTrack && (
            <span
              style={{ backgroundColor: "var(--ok-soft)" }}
              className="hidden rounded-full border border-ok/30 px-2 py-0.5 font-mono text-[10px] font-medium text-ok sm:inline-block"
            >
              推荐 Track {project.winnerTrack}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTrack("A")}
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              track === "A"
                ? "bg-trackA text-white"
                : "border border-line bg-elevated text-muted hover:text-ink"
            }`}
          >
            Track A
          </button>
          <button
            type="button"
            onClick={() => setTrack("B")}
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              track === "B"
                ? "bg-trackB text-white"
                : "border border-line bg-elevated text-muted hover:text-ink"
            }`}
          >
            Track B
          </button>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-line bg-elevated px-2 py-1 text-xs text-ink hover:border-lineStrong"
            title="刷新应用以验证持久化"
          >
            <RefreshCw className="h-3 w-3" />
            刷新
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={`hidden items-center gap-1 rounded-md border px-2 py-1 text-xs sm:inline-flex ${
              copied
                ? "border-ok/40 text-ok"
                : "border-line bg-elevated text-ink hover:border-lineStrong"
            }`}
            title="复制当前分享链接"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" />
                已复制
              </>
            ) : (
              <>
                <Link2 className="h-3 w-3" />
                复制链接
              </>
            )}
          </button>
          <a
            href={`/api/apps/${encodeURIComponent(project.id)}/export?track=${track}`}
            className="hidden items-center gap-1 rounded-md border border-line bg-elevated px-2 py-1 text-xs text-ink hover:border-lineStrong sm:inline-flex"
          >
            <Download className="h-3 w-3" />
            导出
          </a>
          <Link
            href={`/workspace/${project.id}`}
            className="hidden items-center gap-1 rounded-md border border-line bg-elevated px-2 py-1 text-xs text-ink hover:border-lineStrong md:inline-flex"
          >
            <Layers className="h-3 w-3" />
            赛马过程
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <iframe
        key={`${track}-${nonce}`}
        src={`/api/apps/${encodeURIComponent(project.id)}/preview?track=${track}&v=${nonce}`}
        title={project.title}
        className="w-full flex-1 bg-white"
      />
    </div>
  );
}
