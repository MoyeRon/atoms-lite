import { deleteProject, getProject, updateProject } from "@/lib/db";
import type { TrackId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return Response.json({ error: "项目不存在" }, { status: 404 });
  }
  return Response.json({ project });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      selectedTrack?: unknown;
      status?: unknown;
    };
    const nextTrack =
      body.selectedTrack === "A" || body.selectedTrack === "B"
        ? (body.selectedTrack as TrackId)
        : undefined;
    const nextStatus =
      body.status === "running" ? ("running" as const) : undefined;

    if (!nextTrack && !nextStatus) {
      return Response.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const updated = await updateProject(id, (cur) => ({
      ...cur,
      selectedTrack: nextTrack ?? cur.selectedTrack,
      status: nextStatus ?? cur.status,
    }));

    if (!updated) {
      return Response.json({ error: "项目不存在" }, { status: 404 });
    }
    return Response.json({ project: updated });
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const existing = await getProject(id);
  if (!existing) {
    return Response.json({ error: "项目不存在" }, { status: 404 });
  }
  if (existing.isPreset) {
    return Response.json(
      { error: "预置示范项目受保护，不可删除" },
      { status: 403 },
    );
  }
  await deleteProject(id);
  return Response.json({ ok: true });
}
