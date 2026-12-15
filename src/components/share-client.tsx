"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Layers, RefreshCw } from "lucide-react";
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

  return (
    <div className="flex h-screen flex-col bg-canvas">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-borderSubtle bg-surface px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            首页
          </Link>
          <span className="text-slate-600">/</span>
          <h1 className="truncate text-sm font-bold text-white">
            {project.title}
          </h1>
          {project.winnerTrack && (
            <span className="hidden rounded-full border border-mint/30 bg-mint/10 px-2 py-0.5 font-mono text-[10px] text-mint sm:inline-block">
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
                ? "bg-mint text-canvas"
                : "bg-elevated text-slate-300 hover:text-white"
            }`}
          >
            Track A
          </button>
          <button
            type="button"
            onClick={() => setTrack("B")}
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              track === "B"
                ? "bg-amberSignal text-canvas"
                : "bg-elevated text-slate-300 hover:text-white"
            }`}
          >
            Track B
          </button>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-borderSubtle bg-canvas px-2 py-1 text-xs text-slate-300 hover:text-white"
            title="刷新应用以验证持久化"
          >
            <RefreshCw className="h-3 w-3" />
            刷新
          </button>
          <a
            href={`/api/apps/${encodeURIComponent(project.id)}/export?track=${track}`}
            className="inline-flex items-center gap-1 rounded-md border border-borderSubtle bg-canvas px-2 py-1 text-xs text-slate-300 hover:text-white"
          >
            <Download className="h-3 w-3" />
            导出
          </a>
          <Link
            href={`/workspace/${project.id}`}
            className="hidden items-center gap-1 rounded-md border border-borderSubtle bg-canvas px-2 py-1 text-xs text-slate-300 hover:text-white sm:inline-flex"
          >
            <Layers className="h-3 w-3" />
            赛马过程
          </Link>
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
