import { getProject, updateProject } from "@/lib/db";
import { runRacePipeline } from "@/lib/agents/orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
        for await (const event of runRacePipeline(freshProject, req.signal)) {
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
