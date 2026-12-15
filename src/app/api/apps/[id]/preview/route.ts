import { getProject } from "@/lib/db";
import { injectPersistenceBridge } from "@/lib/templates/bridge";
import type { TrackId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return new Response("<h1>404 - Project Not Found</h1>", {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const url = new URL(req.url);
  const rawTrack = url.searchParams.get("track");
  const track: TrackId =
    rawTrack === "A" || rawTrack === "B"
      ? rawTrack
      : project.selectedTrack || project.winnerTrack || "A";

  const artifact = track === "B" ? project.trackB : project.trackA;
  const fallbackArtifact = project.trackA ?? project.trackB;
  const target = artifact?.html ? artifact : fallbackArtifact;

  if (!target?.html) {
    return new Response(
      `<!DOCTYPE html><html lang="zh-CN"><body style="margin:0;background:#0a0c10;color:#94a3b8;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;"><div>Track ${track} 正在生成中…</div></body></html>`,
      {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const html = injectPersistenceBridge(target.html, {
    projectId: project.id,
    track: target.track,
    standalone: false,
  });

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
