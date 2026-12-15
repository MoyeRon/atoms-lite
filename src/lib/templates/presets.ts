import type { AgentLogEntry, ProjectRecord, TrackArtifact } from "@/lib/types";
import { buildFallbackPrd, generateFallbackApp } from "@/lib/templates/fallback-engine";
import { buildDeterministicScorecard, runStaticQa } from "@/lib/agents/qa-judge";

interface PresetSeedDef {
  id: string;
  idea: string;
  titleOverride: string;
  offsetMs: number;
}

const PRESET_DEFS: PresetSeedDef[] = [
  {
    id: "preset-coffee-guide",
    idea: "做一个城市独立咖啡馆探店指南，支持按风味标签筛选、收藏心仪店铺并推荐新店",
    titleOverride: "BeanMap · 独立咖啡探店志",
    offsetMs: 4000,
  },
  {
    id: "preset-kanban",
    idea: "我要一个带优先级、截止日和状态流转的敏捷项目看板",
    titleOverride: "FlowDeck · 敏捷项目看板",
    offsetMs: 3000,
  },
  {
    id: "preset-mortgage",
    idea: "做一个能算房贷月供的计算器，带提前还款对比和方案保存",
    titleOverride: "房贷智算 · 月供与提前还款对比器",
    offsetMs: 2000,
  },
  {
    id: "preset-portfolio",
    idea: "做一个排版精良的个人主页，支持在线编辑个人信息和访客留言",
    titleOverride: "CraftCard · 互动个人主页",
    offsetMs: 1000,
  },
];

export function buildPresetProjects(): ProjectRecord[] {
  const baseTime = 1765700000000; // Deterministic baseline for presets

  return PRESET_DEFS.map((def) => {
    const prd = buildFallbackPrd(def.idea);
    prd.title = def.titleOverride;

    const htmlA = generateFallbackApp(def.idea, prd, "A");
    const htmlB = generateFallbackApp(def.idea, prd, "B");

    const qaA = runStaticQa(htmlA);
    const qaB = runStaticQa(htmlB);

    const trackA: TrackArtifact = {
      track: "A",
      agentName: "Nova · 工程师 A",
      personaTitle: "效率工作台派",
      styleTag: "清爽高效工作台",
      status: "done",
      mode: "fallback",
      html: htmlA,
      durationMs: 1420,
      bytes: qaA.htmlBytes,
      qa: qaA,
    };

    const trackB: TrackArtifact = {
      track: "B",
      agentName: "Kael · 工程师 B",
      personaTitle: "精致体验派",
      styleTag: "深邃交互驾驶舱",
      status: "done",
      mode: "fallback",
      html: htmlB,
      durationMs: 1680,
      bytes: qaB.htmlBytes,
      qa: qaB,
    };

    const judge = buildDeterministicScorecard(trackA, trackB);
    const ts = baseTime + def.offsetMs;

    const logs: AgentLogEntry[] = [
      {
        id: `${def.id}-l1`,
        role: "pm",
        agentName: "Iris · 产品研究员",
        stage: "需求拆解",
        message: `已完成「${prd.title}」需求拆解，锁定 ${prd.coreFeatures.length} 个核心交互与持久化数据结构。`,
        timestamp: ts + 100,
        kind: "handoff",
      },
      {
        id: `${def.id}-l2`,
        role: "dev_a",
        agentName: "Nova · 工程师 A",
        stage: "Track A 实现",
        track: "A",
        message: `按效率工作台方向交付单文件应用（${(qaA.htmlBytes / 1024).toFixed(1)} KB），已接入 ATOMS_DB。`,
        timestamp: ts + 450,
        kind: "success",
      },
      {
        id: `${def.id}-l3`,
        role: "dev_b",
        agentName: "Kael · 工程师 B",
        stage: "Track B 实现",
        track: "B",
        message: `按精致体验派方向交付单文件应用（${(qaB.htmlBytes / 1024).toFixed(1)} KB），已接入 ATOMS_DB。`,
        timestamp: ts + 650,
        kind: "success",
      },
      {
        id: `${def.id}-l4`,
        role: "judge",
        agentName: "Vero · 质检评审官",
        stage: "赛马评审",
        message: judge.verdict,
        timestamp: ts + 900,
        kind: "success",
      },
    ];

    return {
      id: def.id,
      idea: def.idea,
      title: prd.title,
      tagline: prd.tagline,
      category: prd.category,
      status: "completed",
      runtimeMode: "fallback",
      winnerTrack: judge.winner,
      selectedTrack: judge.winner,
      prd,
      logs,
      trackA,
      trackB,
      judge,
      isPreset: true,
      createdAt: ts,
      updatedAt: ts + 1000,
    };
  });
}
