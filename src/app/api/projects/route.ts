import { createProject, listProjectSummaries } from "@/lib/db";
import { getLlmRuntimeInfo } from "@/lib/llm/client";
import { buildFallbackPrd } from "@/lib/templates/fallback-engine";
import type { ProjectRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function makeProjectId(): string {
  return `race_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export async function GET() {
  try {
    const projects = await listProjectSummaries();
    return Response.json({ projects });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to list projects" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { idea?: unknown };
    const idea = typeof body.idea === "string" ? body.idea.trim() : "";
    if (idea.length < 4) {
      return Response.json(
        { error: "请至少输入 4 个字的应用想法描述" },
        { status: 400 },
      );
    }
    if (idea.length > 400) {
      return Response.json(
        { error: "想法描述请控制在 400 字以内" },
        { status: 400 },
      );
    }

    const seedPrd = buildFallbackPrd(idea);
    const now = Date.now();
    const record: ProjectRecord = {
      id: makeProjectId(),
      idea,
      title: seedPrd.title,
      tagline: seedPrd.tagline,
      category: seedPrd.category,
      status: "running",
      runtimeMode: getLlmRuntimeInfo().configured ? "live" : "fallback",
      winnerTrack: null,
      selectedTrack: "A",
      prd: null,
      logs: [],
      trackA: null,
      trackB: null,
      judge: null,
      isPreset: false,
      createdAt: now,
      updatedAt: now,
    };

    const project = await createProject(record);
    return Response.json({ project }, { status: 201 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 },
    );
  }
}
