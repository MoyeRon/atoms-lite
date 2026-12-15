"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Cpu, Database, Zap } from "lucide-react";

interface HealthPayload {
  ok: boolean;
  db: "sqlite" | "postgresql";
  llm: {
    configured: boolean;
    primaryModel: string;
    hasBackup: boolean;
    mockForced: boolean;
  };
}

export function StudioHeader({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: HealthPayload | null) => {
        if (active && d) setHealth(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const llmConfigured = health?.llm.configured ?? false;

  return (
    <header className="sticky top-0 z-30 border-b border-borderSubtle bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-slate-100 transition hover:opacity-90"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amberSignal/40 bg-amberSignal/15 text-amberSignal">
              <Zap className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold tracking-wide sm:text-base">
              ATOMS LITE
            </span>
            <span className="hidden rounded border border-borderSubtle bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 sm:inline-block">
              RACE STUDIO
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {rightSlot}
          {health && (
            <div className="hidden items-center gap-2 md:flex">
              <span
                title={
                  llmConfigured
                    ? `主通道：${health.llm.primaryModel}${health.llm.hasBackup ? "（已配置备用通道）" : ""}`
                    : "未配置 API Key 或处于演示模式，自动启用四层兜底交互模板"
                }
                className={
                  llmConfigured
                    ? "inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 font-mono text-[11px] text-mint"
                    : "inline-flex items-center gap-1.5 rounded-full border border-skyDemo/30 bg-skyDemo/10 px-2.5 py-1 font-mono text-[11px] text-skyDemo"
                }
              >
                <Cpu className="h-3 w-3" />
                {llmConfigured ? `LIVE · ${health.llm.primaryModel}` : "DEMO 降级兜底就绪"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-borderSubtle bg-surface px-2.5 py-1 font-mono text-[11px] text-slate-400">
                <Database className="h-3 w-3 text-slate-400" />
                {health.db === "postgresql" ? "PostgreSQL" : "SQLite WAL"}
              </span>
            </div>
          )}
          {!health && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-borderSubtle bg-surface px-2.5 py-1 font-mono text-[11px] text-slate-500">
              <Activity className="h-3 w-3 animate-pulse" />
              检测中
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
