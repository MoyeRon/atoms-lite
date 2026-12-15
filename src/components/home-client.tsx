"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Layers,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { StudioHeader } from "@/components/header";
import type { AppCategory, ProjectSummary, RuntimeMode } from "@/lib/types";

const STARTER_PROMPTS = [
  {
    label: "宠物领养平台",
    idea: "帮我做个宠物领养平台，支持按品种筛选、收藏心仪宠物并提交领养申请",
  },
  {
    label: "敏捷项目看板",
    idea: "我要一个带优先级、截止日和状态流转的项目看板",
  },
  {
    label: "房贷提前还款计算器",
    idea: "做一个能算房贷月供的计算器，带提前还款对比和方案保存",
  },
  {
    label: "互动个人主页",
    idea: "做一个排版精良的个人主页，支持在线编辑信息并收集访客留言",
  },
];

const CATEGORY_LABEL: Record<AppCategory, string> = {
  directory: "资源广场",
  kanban: "项目看板",
  calculator: "测算工具",
  portfolio: "个人主页",
  custom: "定制应用",
};

function ModeBadge({ mode }: { mode: RuntimeMode }) {
  if (mode === "live") {
    return (
      <span className="rounded border border-mint/30 bg-mint/10 px-1.5 py-0.5 font-mono text-[10px] text-mint">
        LIVE
      </span>
    );
  }
  if (mode === "backup") {
    return (
      <span className="rounded border border-amberSignal/30 bg-amberSignal/10 px-1.5 py-0.5 font-mono text-[10px] text-amberSignal">
        BACKUP
      </span>
    );
  }
  return (
    <span className="rounded border border-skyDemo/30 bg-skyDemo/10 px-1.5 py-0.5 font-mono text-[10px] text-skyDemo">
      DEMO 兜底
    </span>
  );
}

export function HomeClient({
  initialProjects,
}: {
  initialProjects: ProjectSummary[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[]>(initialProjects);
  const [idea, setIdea] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presets = projects.filter((p) => p.isPreset);
  const history = projects.filter((p) => !p.isPreset);

  async function handleStart(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = idea.trim();
    if (trimmed.length < 4) {
      setErrorMsg("请至少输入 4 个字的应用想法，例如「帮我做个宠物领养平台」");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: trimmed }),
      });
      const data = (await res.json()) as {
        project?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.project?.id) {
        setErrorMsg(data.error || "创建项目失败，请重试");
        setSubmitting(false);
        return;
      }
      router.push(`/workspace/${data.project.id}`);
    } catch {
      setErrorMsg("网络请求失败，请检查服务是否运行");
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // Ignore
    }
  }

  return (
    <div className="min-h-screen bg-canvas bg-lab-grid">
      <StudioHeader />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        {/* Hero & Composer */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-borderSubtle bg-surface/90 px-3 py-1 text-xs text-slate-300">
            <Flag className="h-3.5 w-3.5 text-amberSignal" />
            <span>双路并发赛马 · 静态 QA 质检 · ATOMS_DB 双端持久化</span>
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            输入一句话，双路 Agent 赛马
            <span className="mt-1 block bg-gradient-to-r from-mint via-skyDemo to-amberSignal bg-clip-text text-transparent">
              交付可运行、能存数据的网页应用
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            产品研究员 <strong className="text-slate-200">Iris</strong> 拆解需求后，
            <strong className="text-mint">Nova（效率工作台派）</strong> 与{" "}
            <strong className="text-amberSignal">Kael（精致体验派）</strong>{" "}
            并发开写，最后由质检官 <strong className="text-slate-200">Vero</strong>{" "}
            自动打分择优。
          </p>

          {/* 3-step pipeline bar */}
          <div className="mt-6 grid grid-cols-3 gap-2 text-left sm:gap-3">
            <div className="rounded-xl border border-borderSubtle bg-surface/90 p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                STAGE 01 · PM
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-100 sm:text-sm">
                Iris 拆解 PRD
              </div>
              <div className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                定义痛点、交互与状态结构
              </div>
            </div>
            <div className="rounded-xl border border-amberSignal/30 bg-surface/90 p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-amberSignal">
                STAGE 02 · RACE
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-100 sm:text-sm">
                Nova vs Kael 赛马
              </div>
              <div className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                双路并行生成不同风格方案
              </div>
            </div>
            <div className="rounded-xl border border-mint/30 bg-surface/90 p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-mint">
                STAGE 03 · QA
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-100 sm:text-sm">
                Vero 质检择优
              </div>
              <div className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                6 项语法/交互校验与四维打分
              </div>
            </div>
          </div>

          {/* Idea Composer */}
          <form
            onSubmit={handleStart}
            className="mt-6 rounded-2xl border border-borderSubtle bg-surface p-3 shadow-2xl shadow-black/50 sm:p-4"
          >
            <label htmlFor="idea-input" className="sr-only">
              输入你想生成的网页应用想法
            </label>
            <textarea
              id="idea-input"
              rows={3}
              maxLength={400}
              value={idea}
              onChange={(e) => {
                setIdea(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleStart();
                }
              }}
              placeholder="输入你的应用想法，例如：帮我做个宠物领养平台，支持品种筛选、收藏与在线提交领养申请…"
              className="w-full resize-none rounded-xl border border-borderSubtle bg-canvas px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amberSignal/60 focus:outline-none sm:text-base"
            />

            {errorMsg && (
              <div className="mt-2 text-left text-xs text-rose-400">{errorMsg}</div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] text-slate-500">快速试跑:</span>
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setIdea(item.idea);
                      setErrorMsg(null);
                    }}
                    className="rounded-full border border-borderSubtle bg-elevated px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-amberSignal/50 hover:text-white"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amberSignal px-5 py-2.5 text-sm font-bold text-canvas transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在创建赛马任务…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    开始双路赛马
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>⌘ / Ctrl + Enter 快速启动 · 支持无 API Key 四层兜底跑通</span>
              <span className="font-mono">{idea.length}/400</span>
            </div>
          </form>
        </section>

        {/* Showcase Gallery */}
        <section className="mt-14">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amberSignal" />
              <h2 className="font-display text-lg font-bold text-white">
                精选预置成果广场
              </h2>
              <span className="rounded-full border border-borderSubtle bg-surface px-2 py-0.5 font-mono text-[11px] text-slate-400">
                {presets.length} 个可即点即玩
              </span>
            </div>
            <span className="hidden text-xs text-slate-500 sm:inline">
              内置表单操作与刷新持久化，无需等待即可体验
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {presets.map((p) => {
              const winScore =
                p.winnerTrack === "B" ? p.trackBScore : p.trackAScore;
              return (
                <article
                  key={p.id}
                  className="group flex flex-col justify-between rounded-2xl border border-borderSubtle bg-surface p-4 transition hover:border-slate-600"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-borderSubtle bg-elevated px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        {CATEGORY_LABEL[p.category]}
                      </span>
                      {winScore !== null && (
                        <span className="font-mono text-xs font-semibold text-mint">
                          Track {p.winnerTrack} · {winScore}/100
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-bold text-white">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {p.tagline}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-borderSubtle pt-3">
                    <Link
                      href={`/share/${p.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
                    >
                      <Play className="h-3.5 w-3.5 text-mint" />
                      体验交互
                    </Link>
                    <Link
                      href={`/workspace/${p.id}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-borderSubtle px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
                      title="查看多智能体赛马工作区"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      赛马
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* User Generated History */}
        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-skyDemo" />
              <h2 className="font-display text-lg font-bold text-white">
                我的生成记录
              </h2>
              <span className="rounded-full border border-borderSubtle bg-surface px-2 py-0.5 font-mono text-[11px] text-slate-400">
                {history.length} 条已持久化
              </span>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-borderSubtle bg-surface/50 px-6 py-10 text-center text-sm text-slate-500">
              还没有自定义生成记录 — 在上方输入任意想法（或点选一个快速试跑标签），即可观看双路 Agent 赛马交付。
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {history.map((p) => (
                <article
                  key={p.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-borderSubtle bg-surface p-4 transition hover:border-slate-600"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ModeBadge mode={p.runtimeMode} />
                      {p.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-mint">
                          <CheckCircle2 className="h-3 w-3" />
                          胜出 Track {p.winnerTrack ?? "A"}
                        </span>
                      ) : (
                        <span className="text-[11px] text-amberSignal">
                          状态：{p.status}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-slate-500">
                        {new Date(p.createdAt).toLocaleString("zh-CN", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-sm font-bold text-white">
                      {p.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      想法：{p.idea}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={`/workspace/${p.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                    >
                      工作区
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="rounded-lg border border-borderSubtle p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
                      title="删除记录"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
