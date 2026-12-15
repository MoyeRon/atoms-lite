import {
  findRecentCompletedByIdea,
  getProject,
  updateProject,
} from "@/lib/db";
import { runRacePipeline } from "@/lib/agents/orchestrator";
import { getLlmRuntimeInfo } from "@/lib/llm/client";
import { checkAndConsumeLlmQuota, extractClientIp } from "@/lib/llm/quota";
import type { AgentLogEntry } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEDUP_WINDOW_MS = 30 * 60 * 1000;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const project = await getProject(id);

  if (!project) {
    return Response.json({ error: "项目不存在" }, { status: 404 });
  }

  let rerun = false;
  try {
    const body = (await req.json()) as { rerun?: unknown };
    rerun = body?.rerun === true;
  } catch {
    // Body is optional
  }

  // If already completed and caller did not ask to rerun, emit snapshot immediately
  if (project.status === "completed" && !rerun) {
    const encoder = new TextEncoder();
    const snapshot = `data: ${JSON.stringify({ type: "complete", project })}\n\n`;
    return new Response(encoder.encode(snapshot), {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  }

  // Same-idea dedup cache: reuse recent completed output without spending LLM tokens
  if (!rerun) {
    const cached = await findRecentCompletedByIdea(
      project.idea,
      project.id,
      DEDUP_WINDOW_MS,
    );
    if (cached && cached.trackA && cached.trackB && cached.judge && cached.prd) {
      const cacheLog: AgentLogEntry = {
        id: `log_cache_${Date.now().toString(36)}`,
        role: "pm",
        agentName: "Iris · 产品研究员",
        stage: "缓存复用",
        message:
          "命中相同需求短期缓存，已复用 30 分钟内已生成并质检通过的双路结果（零 Token 消耗）。",
        timestamp: Date.now(),
        kind: "handoff",
      };

      const hydrated = await updateProject(id, (cur) => ({
        ...cur,
        title: cached.title,
        tagline: cached.tagline,
        category: cached.category,
        status: "completed",
        runtimeMode: cached.runtimeMode,
        winnerTrack: cached.winnerTrack,
        selectedTrack: cached.selectedTrack,
        prd: cached.prd,
        trackA: cached.trackA,
        trackB: cached.trackB,
        judge: cached.judge,
        logs: [...cached.logs, cacheLog],
      }));

      if (hydrated) {
        const encoder = new TextEncoder();
        const frames = [
          { type: "meta", projectId: hydrated.id, idea: hydrated.idea, title: hydrated.title },
          { type: "mode", mode: hydrated.runtimeMode, reason: "命中相同需求短期缓存，直接复用已验证结果" },
          { type: "log", entry: cacheLog },
          { type: "complete", project: hydrated },
        ]
          .map((ev) => `data: ${JSON.stringify(ev)}\n\n`)
          .join("");

        return new Response(encoder.encode(frames), {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
          },
        });
      }
    }
  }

  // Soft quota guard: when LLM is configured, check per-IP hourly & site daily limits.
  // Never reject with 429/500 — degrade cleanly to DEMO fallback mode instead.
  let forceFallbackReason: string | undefined;
  if (getLlmRuntimeInfo().configured) {
    const clientIp = extractClientIp(req);
    const quota = await checkAndConsumeLlmQuota(clientIp);
    if (!quota.allowed) {
      forceFallbackReason = quota.reason;
    }
  }

  const freshProject = rerun
    ? (await updateProject(id, (cur) => ({
        ...cur,
        status: "running",
        logs: [],
        trackA: null,
        trackB: null,
        judge: null,
      }))) ?? project
    : project;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          closed = true;
        }
      };

      try {
        controller.enqueue(encoder.encode(": connected\n\n"));
        for await (const event of runRacePipeline(freshProject, req.signal, {
          forceFallbackReason,
        })) {
          if (req.signal.aborted) {
            closed = true;
            break;
          }
          send(event);
        }
      } catch (err) {
        send({
          type: "error",
          message:
            err instanceof Error
              ? err.message
              : "流水线发生异常，请重试",
        });
      } finally {
        if (!closed) {
          try {
            controller.close();
          } catch {
            // Stream already closed by client
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
