"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Cpu, Database } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

interface HealthPayload {
  ok: boolean;
  db: "sqlite";
  dbPath?: string;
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
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-ink transition hover:opacity-85"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-btnBg font-mono text-xs font-bold tracking-tight text-btnInk">
              AL
            </span>
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              ATOMS LITE
            </span>
            <span className="hidden border-l border-line pl-2.5 font-mono text-[10px] uppercase tracking-widest text-muted sm:inline-block">
              EDITION // RACE STUDIO
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {rightSlot}
          {health ? (
            <div className="hidden items-center gap-2 md:flex">
              <span
                title={
                  llmConfigured
                    ? `主通道：${health.llm.primaryModel}${health.llm.hasBackup ? "（已配置备用通道）" : ""}`
                    : "未配置 API Key 或处于演示模式，自动启用四层兜底交互模板"
                }
                style={{
                  backgroundColor: llmConfigured
                    ? "var(--ok-soft)"
                    : "var(--demo-soft)",
                }}
                className={
                  llmConfigured
                    ? "inline-flex items-center gap-1.5 rounded-full border border-ok/30 px-2.5 py-1 font-mono text-[11px] font-medium text-ok"
                    : "inline-flex items-center gap-1.5 rounded-full border border-demo/30 px-2.5 py-1 font-mono text-[11px] font-medium text-demo"
                }
              >
                <Cpu className="h-3 w-3" />
                {llmConfigured ? `LIVE · ${health.llm.primaryModel}` : "DEMO 兜底就绪"}
              </span>
              <span
                title={health.dbPath || "本地 SQLite WAL 持久化"}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-muted"
              >
                <Database className="h-3 w-3" />
                SQLite WAL
              </span>
            </div>
          ) : (
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-muted md:inline-flex">
              <Activity className="h-3 w-3 animate-pulse" />
              检测中
            </span>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
