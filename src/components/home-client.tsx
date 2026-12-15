"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StudioHeader } from "@/components/header";
import type { AppCategory, ProjectSummary, RuntimeMode } from "@/lib/types";

const STARTER_PROMPTS = [
  {
    label: "独立咖啡探店志",
    idea: "做一个城市独立咖啡馆探店指南，支持按风味标签筛选、收藏心仪店铺并推荐新店",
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
      <span
        style={{ backgroundColor: "var(--ok-soft)" }}
        className="rounded border border-ok/30 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ok"
      >
        LIVE
      </span>
    );
  }
  if (mode === "backup") {
    return (
      <span
        style={{ backgroundColor: "var(--warn-soft)" }}
        className="rounded border border-warn/30 px-1.5 py-0.5 font-mono text-[10px] font-medium text-warn"
      >
        BACKUP
      </span>
    );
  }
  return (
    <span
      style={{ backgroundColor: "var(--demo-soft)" }}
      className="rounded border border-demo/30 px-1.5 py-0.5 font-mono text-[10px] font-medium text-demo"
    >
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
    <div className="min-h-screen bg-canvas bg-editorial-grid text-ink">
      <StudioHeader />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        {/* Asymmetric Editorial Hero */}
        <section className="grid items-start gap-8 border-b border-line pb-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <div>
            <div className="inline-flex items-center gap-2 border-b border-lineStrong pb-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink">
              <span>01 / MULTI-AGENT APP FACTORY</span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold leading-[1.14] tracking-tight text-ink sm:text-5xl">
              一句话想法，
              <br />
              双路赛马交付真实应用
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              产品研究员 <strong className="font-semibold text-ink">Iris</strong>{" "}
              定义产品契约后，
              <strong className="font-semibold text-trackA">
                Nova（效率工作台派）
              </strong>{" "}
              与{" "}
              <strong className="font-semibold text-trackB">
                Kael（精致体验派）
              </strong>{" "}
              并发开写，最后由质检官{" "}
              <strong className="font-semibold text-ink">Vero</strong>{" "}
              跑完 6 项静态门禁并打分择优。
            </p>

            {/* Editorial Numbered Ledger */}
            <div className="mt-7 divide-y divide-line border-y border-line">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-muted">01</span>
                  <span className="text-sm font-semibold text-ink">
                    Iris · 需求拆解与交接简报
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted">PRD SPEC</span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-trackA">02</span>
                  <span className="text-sm font-semibold text-ink">
                    Nova vs Kael · 双路并发赛马
                  </span>
                </div>
                <span className="font-mono text-[11px] text-trackB">
                  2-TRACK RACE
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-ok">03</span>
                  <span className="text-sm font-semibold text-ink">
                    Vero · 静态 QA + SQLite 持久落盘
                  </span>
                </div>
                <span className="font-mono text-[11px] text-ok">AUTO JUDGE</span>
              </div>
            </div>
          </div>

          {/* Tactile Composer Card */}
          <form
            onSubmit={handleStart}
            className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                NEW RACE BRIEF
              </span>
              <span className="font-mono text-[11px] text-muted">
                {idea.length}/400
              </span>
            </div>

            <label htmlFor="idea-input" className="sr-only">
              输入你想生成的网页应用想法
            </label>
            <textarea
              id="idea-input"
              rows={4}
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
              placeholder="输入你的应用想法，例如：做一个城市独立咖啡馆探店指南，支持风味筛选、收藏与推荐新店…"
              className="w-full resize-none rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-lineStrong focus:outline-none sm:text-base"
            />

            {errorMsg && (
              <div className="mt-2 text-xs text-danger">{errorMsg}</div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[11px] text-muted">
                试跑示例:
              </span>
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setIdea(item.idea);
                    setErrorMsg(null);
                  }}
                  className="rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-lineStrong"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <span className="font-mono text-[11px] text-muted">
                ⌘ / Ctrl + Enter 启动 · 四层兜底防 500
              </span>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-btnBg px-5 py-2.5 text-sm font-semibold text-btnInk transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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
          </form>
        </section>

        {/* Showcase Gallery */}
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                02 / SHOWCASE GALLERY
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">
                精选预置成果广场
              </h2>
            </div>
            <span className="font-mono text-xs text-muted">
              {presets.length} 个可即点即玩 · 表单操作刷新保留
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {presets.map((p, idx) => {
              const winScore =
                p.winnerTrack === "B" ? p.trackBScore : p.trackAScore;
              const winColor =
                p.winnerTrack === "B" ? "text-trackB" : "text-trackA";
              return (
                <article
                  key={p.id}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition hover:border-lineStrong"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
                      <span className="font-mono text-[11px] text-muted">
                        {String(idx + 1).padStart(2, "0")} ·{" "}
                        {CATEGORY_LABEL[p.category]}
                      </span>
                      {winScore !== null && (
                        <span className={`font-mono text-xs font-bold ${winColor}`}>
                          Track {p.winnerTrack} · {winScore}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-bold text-ink">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      {p.tagline}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 pt-3">
                    <Link
                      href={`/share/${p.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-btnBg px-3 py-1.5 text-xs font-semibold text-btnInk transition hover:opacity-90"
                    >
                      <Play className="h-3 w-3" />
                      体验交互
                    </Link>
                    <Link
                      href={`/workspace/${p.id}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-lineStrong"
                      title="查看多智能体赛马工作区"
                    >
                      赛马过程
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* User Generated History */}
        <section className="mt-12">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                03 / PERSISTED ARCHIVE
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">
                我的生成记录
              </h2>
            </div>
            <span className="font-mono text-xs text-muted">
              SQLite 持久化 · {history.length} 条记录
            </span>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center text-sm text-muted">
              还没有自定义生成记录 — 在上方输入任意想法（或点选一个试跑示例），即可观看双路 Agent 赛马交付。
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {history.map((p) => (
                <article
                  key={p.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4 transition hover:border-lineStrong"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ModeBadge mode={p.runtimeMode} />
                      {p.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ok">
                          <CheckCircle2 className="h-3 w-3" />
                          胜出 Track {p.winnerTrack ?? "A"}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-warn">
                          状态：{p.status}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-muted">
                        {new Date(p.createdAt).toLocaleString("zh-CN", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-sm font-bold text-ink">
                      {p.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      想法：{p.idea}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={`/workspace/${p.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-btnBg px-3 py-1.5 text-xs font-semibold text-btnInk hover:opacity-90"
                    >
                      工作区
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="rounded-lg border border-line bg-elevated p-1.5 text-muted transition hover:border-danger/50 hover:text-danger"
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
