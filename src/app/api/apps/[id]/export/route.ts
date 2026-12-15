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
    return Response.json({ error: "项目不存在" }, { status: 404 });
  }

  const url = new URL(req.url);
  const rawTrack = url.searchParams.get("track");
  const track: TrackId =
    rawTrack === "A" || rawTrack === "B"
      ? rawTrack
      : project.selectedTrack || project.winnerTrack || "A";

  const artifact = (track === "B" ? project.trackB : project.trackA) ?? project.trackA ?? project.trackB;
  if (!artifact?.html) {
    return Response.json({ error: "应用产物尚未就绪" }, { status: 404 });
  }

  const html = injectPersistenceBridge(artifact.html, {
    projectId: project.id,
    track: artifact.track,
    standalone: true,
  });

  const safeAsciiSlug =
    project.id.replace(/[^a-zA-Z0-9_-]/g, "") || "atoms-app";
  const filename = `${safeAsciiSlug}-track-${artifact.track}.html`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
