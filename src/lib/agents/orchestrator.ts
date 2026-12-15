import type {
  AgentLogEntry,
  AgentRole,
  PrdSpec,
  ProjectRecord,
  RuntimeMode,
  SseEvent,
  TrackArtifact,
  TrackId,
} from "@/lib/types";
import { updateProject } from "@/lib/db";
import { complete, getLlmRuntimeInfo, LlmUnavailableError } from "@/lib/llm/client";
import { buildDevPrompt, PM_SYSTEM_PROMPT } from "@/lib/llm/prompts";
import { buildFallbackPrd, generateFallbackApp } from "@/lib/templates/fallback-engine";
import { evaluateRace, runStaticQa } from "@/lib/agents/qa-judge";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function makeLog(
  role: AgentRole,
  agentName: string,
  stage: string,
  message: string,
  opts?: { track?: TrackId; kind?: AgentLogEntry["kind"] },
): AgentLogEntry {
  return {
    id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    role,
    agentName,
    stage,
    message,
    timestamp: Date.now(),
    track: opts?.track,
    kind: opts?.kind ?? "info",
  };
}

function extractHtmlDocument(raw: string): string | null {
  const cleaned = raw
    .replace(/^```(?:html)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const start = cleaned.search(/<!doctype\s+html/i);
  const htmlStart = start !== -1 ? start : cleaned.search(/<html[\s>]/i);
  if (htmlStart === -1) return null;

  const end = cleaned.search(/<\/html>/i);
  if (end === -1) return null;
  let doc = cleaned.slice(htmlStart, end + 7).trim();
  if (!/^<!doctype/i.test(doc)) {
    doc = `<!DOCTYPE html>\n${doc}`;
  }
  return doc;
}

function parsePrdJson(raw: string, fallback: PrdSpec): PrdSpec {
  try {
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const obj = JSON.parse(cleaned) as Partial<PrdSpec>;
    const validCat = ["kanban", "directory", "calculator", "portfolio", "custom"].includes(
      String(obj.category),
    )
      ? (obj.category as PrdSpec["category"])
      : fallback.category;

    return {
      title: typeof obj.title === "string" && obj.title.trim() ? obj.title.trim().slice(0, 24) : fallback.title,
      subtitle: typeof obj.subtitle === "string" && obj.subtitle.trim() ? obj.subtitle.trim().slice(0, 40) : fallback.subtitle,
      tagline: typeof obj.tagline === "string" && obj.tagline.trim() ? obj.tagline.trim().slice(0, 60) : fallback.tagline,
      category: validCat,
      targetUsers:
        Array.isArray(obj.targetUsers) && obj.targetUsers.length > 0
          ? obj.targetUsers.slice(0, 3).map(String)
          : fallback.targetUsers,
      problem: typeof obj.problem === "string" && obj.problem.trim() ? obj.problem.trim() : fallback.problem,
      coreFeatures:
        Array.isArray(obj.coreFeatures) && obj.coreFeatures.length > 0
          ? obj.coreFeatures.slice(0, 3).map((f) => ({
              title: String(f.title || "核心能力"),
              desc: String(f.desc || ""),
            }))
          : fallback.coreFeatures,
      stateSchemaSummary:
        typeof obj.stateSchemaSummary === "string" && obj.stateSchemaSummary.trim()
          ? obj.stateSchemaSummary.trim()
          : fallback.stateSchemaSummary,
      trackABrief:
        typeof obj.trackABrief === "string" && obj.trackABrief.trim()
          ? obj.trackABrief.trim()
          : fallback.trackABrief,
      trackBBrief:
        typeof obj.trackBBrief === "string" && obj.trackBBrief.trim()
          ? obj.trackBBrief.trim()
          : fallback.trackBBrief,
      handoffNote:
        typeof obj.handoffNote === "string" && obj.handoffNote.trim()
          ? obj.handoffNote.trim()
          : fallback.handoffNote,
    };
  } catch {
    return fallback;
  }
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === "AbortError" || /aborted/i.test(err.message))
  );
}

/**
 * AsyncGenerator orchestrating the 3-stage 2-Track Race Pipeline:
 * 1. Iris (PM) -> PRD & handoff
 * 2. Nova (Track A) || Kael (Track B) -> Concurrent Race with live SSE telemetry
 * 3. Vero (QA Judge) -> Static QA + Scorecard + Winner selection
 */
export async function* runRacePipeline(
  initialProject: ProjectRecord,
  signal?: AbortSignal,
  options?: { forceFallbackReason?: string },
): AsyncGenerator<SseEvent> {
  const projectId = initialProject.id;
  const idea = initialProject.idea;
  const logs: AgentLogEntry[] = [];
  let runtimeMode: RuntimeMode =
    options?.forceFallbackReason || !getLlmRuntimeInfo().configured
      ? "fallback"
      : "live";

  const pushLog = (entry: AgentLogEntry): SseEvent => {
    logs.push(entry);
    return { type: "log", entry };
  };

  yield { type: "meta", projectId, idea, title: initialProject.title };
  yield {
    type: "mode",
    mode: runtimeMode,
    reason:
      options?.forceFallbackReason ||
      (runtimeMode === "live"
        ? "已启用 DeepSeek 实时生成通道"
        : "未配置 API Key 或处于演示模式，启用高保真交互模板兜底"),
  };

  // =========================================================================
  // STAGE 1: Iris (PM) — PRD & Dual-Track Briefs
  // =========================================================================
  yield { type: "stage", stage: "pm", status: "start" };
  yield pushLog(
    makeLog("pm", "Iris · 产品研究员", "需求拆解", `收到想法「${idea}」，正在拆解用户痛点、状态模型与双路赛马简报…`),
  );

  if (options?.forceFallbackReason) {
    yield pushLog(
      makeLog("pm", "Iris · 产品研究员", "配额熔断", options.forceFallbackReason, {
        kind: "warn",
      }),
    );
  }

  const fallbackPrd = buildFallbackPrd(idea);
  let prd: PrdSpec = fallbackPrd;

  if (runtimeMode !== "fallback") {
    try {
      const res = await complete(
        [
          { role: "system", content: PM_SYSTEM_PROMPT },
          { role: "user", content: idea },
        ],
        { json: true, maxTokens: 4096, timeoutMs: 35_000, temperature: 0.5, signal },
      );
      prd = parsePrdJson(res.content, fallbackPrd);
      if (res.mode === "backup") {
        runtimeMode = "backup";
        yield { type: "mode", mode: "backup", reason: "主模型限流，已无缝切换至备用模型通道" };
      }
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) {
        await updateProject(projectId, (cur) => ({ ...cur, status: "cancelled", logs }));
        yield { type: "cancelled", project: { ...initialProject, status: "cancelled", logs } };
        return;
      }
      runtimeMode = "fallback";
      const reason =
        err instanceof LlmUnavailableError
          ? err.message
          : "上游产品模型暂不可用，已切换本地行业 PRD 引擎兜底";
      yield { type: "mode", mode: "fallback", reason };
      yield pushLog(makeLog("pm", "Iris · 产品研究员", "降级切换", reason, { kind: "warn" }));
    }
  } else {
    await sleep(420);
  }

  if (signal?.aborted) return;

  yield { type: "prd", prd, mode: runtimeMode };
  yield pushLog(
    makeLog(
      "pm",
      "Iris · 产品研究员",
      "交接双路",
      `PRD 定稿「${prd.title}」（${prd.category}）：${prd.handoffNote}`,
      { kind: "handoff" },
    ),
  );
  yield { type: "stage", stage: "pm", status: "done" };

  // Persist PM output immediately so refresh mid-race retains PRD & logs
  await updateProject(projectId, (cur) => ({
    ...cur,
    title: prd.title,
    tagline: prd.tagline,
    category: prd.category,
    runtimeMode,
    prd,
    logs: [...logs],
  }));

  // =========================================================================
  // STAGE 2: Nova (Track A) || Kael (Track B) — Concurrent Race
  // =========================================================================
  yield { type: "stage", stage: "race", status: "start" };
  yield pushLog(
    makeLog(
      "dev_a",
      "Nova · 工程师 A",
      "赛马起跑",
      `领命！按「效率工作台派」方案启动编码：${prd.trackABrief.slice(0, 48)}…`,
      { track: "A" },
    ),
  );
  yield pushLog(
    makeLog(
      "dev_b",
      "Kael · 工程师 B",
      "赛马起跑",
      `领命！按「精致体验派」方案启动编码：${prd.trackBBrief.slice(0, 48)}…`,
      { track: "B" },
    ),
  );

  // Event queue bridges concurrent track workers into the single SSE generator
  const queue: SseEvent[] = [];
  let notifyQueue: (() => void) | null = null;
  const enqueue = (ev: SseEvent) => {
    queue.push(ev);
    if (notifyQueue) {
      const fn = notifyQueue;
      notifyQueue = null;
      fn();
    }
  };

  const trackStartedAt: Record<TrackId, number> = {
    A: Date.now(),
    B: Date.now(),
  };
  const trackBytes: Record<TrackId, number> = { A: 0, B: 0 };
  const trackDoneFlag: Record<TrackId, boolean> = { A: false, B: false };
  const trackModeState: Record<TrackId, RuntimeMode> = {
    A: runtimeMode,
    B: runtimeMode,
  };

  const runSingleTrack = async (
    track: TrackId,
    staggerMs: number,
  ): Promise<TrackArtifact> => {
    const agentName = track === "A" ? "Nova · 工程师 A" : "Kael · 工程师 B";
    const personaTitle = track === "A" ? "效率工作台派" : "精致体验派";
    const styleTag = track === "A" ? "清爽高效工作台" : "深邃交互驾驶舱";
    const role: AgentRole = track === "A" ? "dev_a" : "dev_b";

    if (staggerMs > 0) await sleep(staggerMs);
    trackStartedAt[track] = Date.now();

    let html = "";
    let mode: RuntimeMode = runtimeMode;
    let fallbackReason = "";

    if (mode !== "fallback") {
      try {
        const prompt = buildDevPrompt(track, prd, idea);
        const envMax = Number(process.env.LLM_MAX_TOKENS);
        const devMaxTokens =
          Number.isFinite(envMax) && envMax >= 256 ? Math.floor(envMax) : 262_144;
        let lastEmitAt = 0;
        const res = await complete(
          [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user },
          ],
          {
            maxTokens: devMaxTokens,
            timeoutMs: 150_000,
            temperature: track === "A" ? 0.5 : 0.72,
            signal,
            onChunk: (_delta, totalChars) => {
              const approxBytes = totalChars * 2;
              trackBytes[track] = approxBytes;
              const now = Date.now();
              if (now - lastEmitAt >= 450) {
                lastEmitAt = now;
                const phase =
                  totalChars < 1200
                    ? "编写样式骨架…"
                    : totalChars < 4200
                      ? "构建交互控件与状态…"
                      : "接入 ATOMS_DB 持久化…";
                enqueue({
                  type: "track:progress",
                  track,
                  status: "running",
                  bytes: approxBytes,
                  elapsedMs: now - trackStartedAt[track],
                  phase,
                  mode,
                });
              }
            },
          },
        );

        mode = res.mode;
        trackModeState[track] = mode;
        const extracted = extractHtmlDocument(res.content);
        if (!extracted) {
          fallbackReason = "生成 HTML 缺少闭合标签，已启用内置同域交互模板接管";
        } else {
          const check = runStaticQa(extracted);
          if (!check.syntaxValid || check.htmlBytes < 1200) {
            fallbackReason = "静态 JS 语法校验未通过，已自动切换兜底模板保证可运行";
          } else {
            html = extracted;
          }
        }
      } catch (err) {
        if (isAbortError(err) || signal?.aborted) {
          throw err;
        }
        fallbackReason =
          err instanceof Error
            ? `模型通道异常 (${err.message.slice(0, 60)})，已无缝降级至交互模板`
            : "模型调用异常，已降级至交互模板";
      }
    } else {
      // Smooth realistic progress steps in demo fallback mode (~1.3s - 1.8s)
      const targetHtml = generateFallbackApp(idea, prd, track);
      const steps = [
        { delay: 420, pct: 0.3, phase: "搭建响应式样式与主题变量…" },
        { delay: 480, pct: 0.68, phase: "绑定核心表单与状态筛选逻辑…" },
        { delay: track === "A" ? 360 : 560, pct: 1.0, phase: "接入 ATOMS_DB 并完成自检" },
      ];
      for (const s of steps) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        await sleep(s.delay);
        const approxBytes = Math.round(Buffer.byteLength(targetHtml, "utf8") * s.pct);
        trackBytes[track] = approxBytes;
        enqueue({
          type: "track:progress",
          track,
          status: "running",
          bytes: approxBytes,
          elapsedMs: Date.now() - trackStartedAt[track],
          phase: s.phase,
          mode: "fallback",
        });
      }
      html = targetHtml;
    }

    if (!html) {
      mode = "fallback";
      trackModeState[track] = "fallback";
      html = generateFallbackApp(idea, prd, track);
      if (fallbackReason) {
        enqueue(
          pushLog(makeLog(role, agentName, `Track ${track} 兜底`, fallbackReason, { track, kind: "warn" })),
        );
      }
    }

    const qa = runStaticQa(html);
    const durationMs = Date.now() - trackStartedAt[track];
    const artifact: TrackArtifact = {
      track,
      agentName,
      personaTitle,
      styleTag,
      status: "done",
      mode,
      html,
      durationMs,
      bytes: qa.htmlBytes,
      qa,
    };

    trackDoneFlag[track] = true;
    enqueue({ type: "track:done", track, artifact });
    enqueue(
      pushLog(
        makeLog(
          role,
          agentName,
          `Track ${track} 完赛`,
          `交付完成（${(qa.htmlBytes / 1024).toFixed(1)} KB · ${(durationMs / 1000).toFixed(1)}s · 静态 QA ${qa.passed ? "全部通过" : "部分告警"}）`,
          { track, kind: "success" },
        ),
      ),
    );
    return artifact;
  };

  // Heartbeat keeps elapsed timers smoothly ticking on client even during initial LLM TTFB
  const heartbeatId = setInterval(() => {
    const now = Date.now();
    (["A", "B"] as TrackId[]).forEach((t) => {
      if (!trackDoneFlag[t]) {
        enqueue({
          type: "track:progress",
          track: t,
          status: "running",
          bytes: trackBytes[t],
          elapsedMs: now - trackStartedAt[t],
          phase: trackBytes[t] > 0 ? "持续流式生成中…" : "等待模型首字节响应…",
          mode: trackModeState[t],
        });
      }
    });
    enqueue({ type: "heartbeat", timestamp: now });
  }, 900);

  let trackAResult: TrackArtifact | null = null;
  let trackBResult: TrackArtifact | null = null;
  let allSettled = false;

  const racePromise = Promise.allSettled([
    runSingleTrack("A", 0),
    runSingleTrack("B", 550),
  ]).then((results) => {
    allSettled = true;
    clearInterval(heartbeatId);
    if (results[0].status === "fulfilled") trackAResult = results[0].value;
    if (results[1].status === "fulfilled") trackBResult = results[1].value;
    if (notifyQueue) {
      const fn = notifyQueue;
      notifyQueue = null;
      fn();
    }
  });

  try {
    while (!allSettled || queue.length > 0) {
      if (signal?.aborted) break;
      if (queue.length > 0) {
        yield queue.shift()!;
      } else if (!allSettled) {
        await new Promise<void>((resolve) => {
          notifyQueue = resolve;
        });
      }
    }
    await racePromise;
  } finally {
    clearInterval(heartbeatId);
  }

  if (signal?.aborted) {
    const partialSaved = await updateProject(projectId, (cur) => ({
      ...cur,
      status: "cancelled",
      runtimeMode,
      prd,
      trackA: trackAResult ?? cur.trackA,
      trackB: trackBResult ?? cur.trackB,
      logs: [...logs],
    }));
    if (partialSaved) yield { type: "cancelled", project: partialSaved };
    return;
  }

  // Guarantee both tracks exist even if something unexpected occurred
  if (!trackAResult) {
    const html = generateFallbackApp(idea, prd, "A");
    const qa = runStaticQa(html);
    trackAResult = {
      track: "A",
      agentName: "Nova · 工程师 A",
      personaTitle: "效率工作台派",
      styleTag: "清爽高效工作台",
      status: "done",
      mode: "fallback",
      html,
      durationMs: Date.now() - trackStartedAt.A,
      bytes: qa.htmlBytes,
      qa,
    };
    yield { type: "track:done", track: "A", artifact: trackAResult };
  }
  if (!trackBResult) {
    const html = generateFallbackApp(idea, prd, "B");
    const qa = runStaticQa(html);
    trackBResult = {
      track: "B",
      agentName: "Kael · 工程师 B",
      personaTitle: "精致体验派",
      styleTag: "深邃交互驾驶舱",
      status: "done",
      mode: "fallback",
      html,
      durationMs: Date.now() - trackStartedAt.B,
      bytes: qa.htmlBytes,
      qa,
    };
    yield { type: "track:done", track: "B", artifact: trackBResult };
  }

  yield { type: "stage", stage: "race", status: "done" };

  // Recompute effective runtimeMode based on actual track outcomes
  if (trackAResult.mode === "live" || trackBResult.mode === "live") {
    runtimeMode = "live";
  } else if (trackAResult.mode === "backup" || trackBResult.mode === "backup") {
    runtimeMode = "backup";
  } else {
    runtimeMode = "fallback";
  }

  // =========================================================================
  // STAGE 3: Vero (QA Judge) — 6-Gate Check + 4-Dim Scorecard + Winner
  // =========================================================================
  yield { type: "stage", stage: "judge", status: "start" };
  yield pushLog(
    makeLog(
      "judge",
      "Vero · 质检评审官",
      "四维打分",
      "正在对 Track A 与 Track B 执行结构完整性、交互深度、数据持久化与视觉契合度综合评分…",
    ),
  );

  const scorecard = await evaluateRace(
    idea,
    prd,
    trackAResult,
    trackBResult,
    signal,
  );

  if (signal?.aborted) {
    const cancelledProject = await updateProject(projectId, (cur) => ({
      ...cur,
      status: "cancelled",
      runtimeMode,
      prd,
      trackA: trackAResult,
      trackB: trackBResult,
      logs: [...logs],
    }));
    if (cancelledProject) yield { type: "cancelled", project: cancelledProject };
    return;
  }

  yield { type: "judge", scorecard };
  yield pushLog(
    makeLog(
      "judge",
      "Vero · 质检评审官",
      "裁定胜出",
      `Track A ${scorecard.trackA.total}分 vs Track B ${scorecard.trackB.total}分 → 推荐 Track ${scorecard.winner}。${scorecard.verdict}`,
      { kind: "success" },
    ),
  );
  yield { type: "stage", stage: "judge", status: "done" };

  const completed = await updateProject(projectId, (cur) => ({
    ...cur,
    title: prd.title,
    tagline: prd.tagline,
    category: prd.category,
    status: "completed",
    runtimeMode,
    winnerTrack: scorecard.winner,
    selectedTrack: scorecard.winner,
    prd,
    trackA: trackAResult,
    trackB: trackBResult,
    judge: scorecard,
    logs: [...logs],
  }));

  if (completed) {
    yield { type: "complete", project: completed };
  }
}
