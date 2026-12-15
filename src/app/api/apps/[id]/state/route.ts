import { getAppState, getProject, saveAppState } from "@/lib/db";
import type { TrackId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_STATE_BYTES = 256 * 1024;

function resolveTrack(req: Request): TrackId {
  const url = new URL(req.url);
  return url.searchParams.get("track") === "B" ? "B" : "A";
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const track = resolveTrack(req);
  const state = await getAppState(id, track);
  return Response.json(
    { projectId: id, track, state },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const track = resolveTrack(req);

  const project = await getProject(id);
  if (!project) {
    return Response.json({ error: "项目不存在" }, { status: 404 });
  }

  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_STATE_BYTES) {
      return Response.json(
        { error: "State payload exceeds 256KB limit" },
        { status: 413 },
      );
    }
    const parsed = JSON.parse(raw) as unknown;
    await saveAppState(id, track, parsed);
    return Response.json({ ok: true, projectId: id, track });
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
