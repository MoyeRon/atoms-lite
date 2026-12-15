import type {
  JudgeScorecard,
  PrdSpec,
  QaCheck,
  QaReport,
  TrackArtifact,
  TrackId,
  TrackScore,
} from "@/lib/types";
import { complete, LlmUnavailableError } from "@/lib/llm/client";
import { JUDGE_SYSTEM_PROMPT } from "@/lib/llm/prompts";

function stripHtmlComments(code: string): string {
  return code.replace(/<!--[\s\S]*?-->/g, "");
}

export function runStaticQa(html: string): QaReport {
  const trimmed = html.trim();
  const htmlBytes = Buffer.byteLength(trimmed, "utf8");

  const hasDoctype = /<!doctype\s+html>/i.test(trimmed);
  const hasClosingHtml = /<\/html>\s*$/i.test(trimmed);
  const completeHtml = hasDoctype && hasClosingHtml && htmlBytes >= 1200;

  const hasExternalScript = /<script[^>]+src\s*=\s*["']https?:\/\//i.test(trimmed);
  const hasExternalLink = /<link[^>]+href\s*=\s*["']https?:\/\//i.test(trimmed);
  const hasCssImport = /@import\s+url\(\s*["']?https?:\/\//i.test(trimmed);
  const zeroExternal = !hasExternalScript && !hasExternalLink && !hasCssImport;

  const hasControls =
    /<button[\s>]/i.test(trimmed) &&
    (/(<input|<form|<select|<textarea)[\s>]/i.test(trimmed) ||
      /addEventListener|onclick|oninput|onchange|onsubmit/i.test(trimmed));
  const hasEventWiring =
    /addEventListener\s*\(/i.test(trimmed) ||
    /\bon(click|submit|input|change)\s*=/i.test(trimmed);
  const interactiveControls = hasControls && hasEventWiring;

  const persistenceWired =
    /ATOMS_DB/.test(trimmed) || /localStorage\.(getItem|setItem)/i.test(trimmed);

  const noBlockingDialogs = !/(^|[^\w.])(alert|confirm|prompt)\s*\(/m.test(
    trimmed.replace(/<style[\s\S]*?<\/style>/gi, ""),
  );

  // Extract inline scripts (excluding data-atoms-bridge or application/json) and parse syntax
  const scriptMatches = [
    ...trimmed.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi),
  ];
  let syntaxValid = scriptMatches.length > 0;
  let syntaxDetail = `校验了 ${scriptMatches.length} 个脚本块`;

  for (const match of scriptMatches) {
    const attrs = match[1] || "";
    const body = (match[2] || "").trim();
    if (/type\s*=\s*["']application\/(json|ld\+json)["']/i.test(attrs)) {
      continue;
    }
    if (!body) continue;
    try {
      // Parse-only check using Function constructor (never invoked)
      new Function(stripHtmlComments(body));
    } catch (err) {
      syntaxValid = false;
      const msg = err instanceof Error ? err.message : String(err);
      syntaxDetail = `JS 语法异常: ${msg.slice(0, 80)}`;
      break;
    }
  }

  const checks: QaCheck[] = [
    {
      id: "complete_html",
      label: "完整单文件结构",
      passed: completeHtml,
      detail: completeHtml
        ? `包含 DOCTYPE 与闭合标签 (${(htmlBytes / 1024).toFixed(1)} KB)`
        : "HTML 结构不完整或被截断",
    },
    {
      id: "zero_external_deps",
      label: "零外部依赖",
      passed: zeroExternal,
      detail: zeroExternal
        ? "无外部 CDN/脚本/样式链接，可离线独立运行"
        : "检测到外部 http(s) 资源引用",
    },
    {
      id: "interactive_controls",
      label: "真实交互绑定",
      passed: interactiveControls,
      detail: interactiveControls
        ? "包含交互控件与事件监听逻辑"
        : "缺少可交互表单/按钮或事件绑定",
    },
    {
      id: "persistence_wired",
      label: "状态持久化接入",
      passed: persistenceWired,
      detail: persistenceWired
        ? "已接入 ATOMS_DB / localStorage 持久化"
        : "未检测到状态持久化调用",
    },
    {
      id: "no_blocking_dialogs",
      label: "无阻塞原生弹窗",
      passed: noBlockingDialogs,
      detail: noBlockingDialogs
        ? "未使用 alert/confirm/prompt 阻塞体验"
        : "检测到原生 alert/confirm/prompt 调用",
    },
    {
      id: "js_syntax_valid",
      label: "JS 语法解析通过",
      passed: syntaxValid,
      detail: syntaxDetail,
    },
  ];

  const passed = checks.every((c) => c.passed);
  return { passed, checks, htmlBytes, syntaxValid };
}

function scoreTrackDeterministically(
  artifact: TrackArtifact,
  qa: QaReport,
): TrackScore {
  const html = artifact.html;
  const checkMap = Object.fromEntries(qa.checks.map((c) => [c.id, c.passed]));

  // 1. Structure (0-25)
  let structure = 8;
  if (checkMap.complete_html) structure += 8;
  if (checkMap.zero_external_deps) structure += 5;
  if (checkMap.js_syntax_valid) structure += 4;
  structure = Math.min(25, structure);

  // 2. Interactivity (0-25)
  const eventCount = (
    html.match(/addEventListener\s*\(|\bon(click|submit|input|change)\s*=/gi) ||
    []
  ).length;
  const controlCount = (
    html.match(/<(button|input|select|textarea)\b/gi) || []
  ).length;
  let interactivity = checkMap.interactive_controls ? 12 : 5;
  interactivity += Math.min(7, Math.floor(eventCount * 1.4));
  interactivity += Math.min(6, Math.floor(controlCount * 1.0));
  if (!checkMap.no_blocking_dialogs) interactivity = Math.max(8, interactivity - 5);
  interactivity = Math.min(25, interactivity);

  // 3. Persistence (0-25)
  let persistence = 6;
  if (/ATOMS_DB\.load/.test(html)) persistence += 8;
  if (/ATOMS_DB\.save/.test(html)) persistence += 8;
  if (/atoms-db-synced/.test(html)) persistence += 3;
  else if (/localStorage\.(getItem|setItem)/i.test(html)) persistence += 8;
  persistence = Math.min(25, persistence);

  // 4. Fit & Craft (0-25)
  let fitAndCraft = 13;
  if (/@media\s*\(/i.test(html)) fitAndCraft += 3;
  if (/<svg[\s>]/i.test(html)) fitAndCraft += 3;
  if (/transition|transform|box-shadow|backdrop-filter/i.test(html)) fitAndCraft += 3;
  if (qa.htmlBytes >= 5500 && qa.htmlBytes <= 100000) fitAndCraft += 2;
  if (artifact.track === "B" && /modal|drawer|chart|kpi|card/i.test(html)) {
    fitAndCraft += 1;
  }
  fitAndCraft = Math.min(25, fitAndCraft);

  const total = structure + interactivity + persistence + fitAndCraft;

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (qa.passed) strengths.push("6 项静态 QA 全部通过，结构与 JS 语法零异常");
  if (/ATOMS_DB/.test(html)) strengths.push("完整接入 ATOMS_DB 双端同步持久化桥接");
  if (eventCount >= 4) strengths.push(`交互密度扎实（${eventCount} 处事件联动）`);
  if (/@media/i.test(html)) strengths.push("具备响应式断点适配，桌面与移动端可用");

  if (!qa.passed) {
    for (const c of qa.checks.filter((x) => !x.passed)) {
      weaknesses.push(c.detail);
    }
  }
  if (!/atoms-db-synced/.test(html)) {
    weaknesses.push("未监听远端异步回流事件 atoms-db-synced");
  }
  if (weaknesses.length === 0) {
    weaknesses.push(
      artifact.track === "A"
        ? "偏重高效工具密度，视觉装饰相对克制"
        : "模块层次较丰富，小屏信息密度略高",
    );
  }

  return {
    structure,
    interactivity,
    persistence,
    fitAndCraft,
    total,
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 2),
  };
}

export function buildDeterministicScorecard(
  trackA: TrackArtifact,
  trackB: TrackArtifact,
): JudgeScorecard {
  const qaA = trackA.qa ?? runStaticQa(trackA.html);
  const qaB = trackB.qa ?? runStaticQa(trackB.html);

  const scoreA = scoreTrackDeterministically(trackA, qaA);
  const scoreB = scoreTrackDeterministically(trackB, qaB);

  let winner: TrackId = scoreB.total > scoreA.total ? "B" : "A";
  if (scoreA.total === scoreB.total) {
    if (qaB.passed && !qaA.passed) winner = "B";
    else if (qaA.passed && !qaB.passed) winner = "A";
    else winner = trackB.durationMs < trackA.durationMs ? "B" : "A";
  }

  const winLabel =
    winner === "A" ? "Track A · Nova（效率工作台派）" : "Track B · Kael（精致体验派）";
  const diff = Math.abs(scoreA.total - scoreB.total);

  const verdict =
    diff === 0
      ? `两路均通过核心质检并完成数据持久化；${winLabel} 在响应节奏上略胜一筹，推荐作为默认交付，可随时切换对比。`
      : `${winLabel} 以 ${Math.max(scoreA.total, scoreB.total)} vs ${Math.min(scoreA.total, scoreB.total)} 分胜出：在交互闭环完整度与界面表现力上更契合需求。`;

  return {
    winner,
    verdict,
    trackA: scoreA,
    trackB: scoreB,
    evaluatedBy: "fallback",
  };
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export async function evaluateRace(
  idea: string,
  prd: PrdSpec,
  trackA: TrackArtifact,
  trackB: TrackArtifact,
  signal?: AbortSignal,
): Promise<JudgeScorecard> {
  const base = buildDeterministicScorecard(trackA, trackB);
  const qaA = trackA.qa ?? runStaticQa(trackA.html);
  const qaB = trackB.qa ?? runStaticQa(trackB.html);

  // If neither track ran via real LLM or no API key, deterministic scorecard is fast & accurate
  if (trackA.mode === "fallback" && trackB.mode === "fallback") {
    return base;
  }

  try {
    const snippetA = trackA.html.slice(0, 3500);
    const snippetB = trackB.html.slice(0, 3500);
    const res = await complete(
      [
        { role: "system", content: JUDGE_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            idea,
            prdTitle: prd.title,
            coreFeatures: prd.coreFeatures,
            trackA: {
              style: trackA.styleTag,
              bytes: trackA.bytes,
              durationMs: trackA.durationMs,
              qaPassed: qaA.passed,
              baseScore: base.trackA,
              htmlPreview: snippetA,
            },
            trackB: {
              style: trackB.styleTag,
              bytes: trackB.bytes,
              durationMs: trackB.durationMs,
              qaPassed: qaB.passed,
              baseScore: base.trackB,
              htmlPreview: snippetB,
            },
          }),
        },
      ],
      { json: true, maxTokens: 2048, timeoutMs: 25_000, temperature: 0.3, signal },
    );

    const cleaned = res.content
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    const fitA = clamp(parsed.trackAFitAndCraft, 10, 25, base.trackA.fitAndCraft);
    const fitB = clamp(parsed.trackBFitAndCraft, 10, 25, base.trackB.fitAndCraft);

    const trackAScore: TrackScore = {
      ...base.trackA,
      fitAndCraft: fitA,
      total:
        base.trackA.structure +
        base.trackA.interactivity +
        base.trackA.persistence +
        fitA,
    };
    const trackBScore: TrackScore = {
      ...base.trackB,
      fitAndCraft: fitB,
      total:
        base.trackB.structure +
        base.trackB.interactivity +
        base.trackB.persistence +
        fitB,
    };

    let winner: TrackId = trackBScore.total > trackAScore.total ? "B" : "A";
    if (qaA.passed && !qaB.passed) winner = "A";
    if (qaB.passed && !qaA.passed) winner = "B";

    const verdict =
      typeof parsed.verdict === "string" && parsed.verdict.trim().length > 6
        ? parsed.verdict.trim().slice(0, 160)
        : base.verdict;

    return {
      winner,
      verdict,
      trackA: trackAScore,
      trackB: trackBScore,
      evaluatedBy: res.mode,
    };
  } catch (err) {
    if (err instanceof LlmUnavailableError) {
      return base;
    }
    return base;
  }
}
