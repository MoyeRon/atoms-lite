import Link from "next/link";
import { getProject } from "@/lib/db";
import { ShareClient } from "@/components/share-client";
import type { TrackId } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SharePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ track?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const project = await getProject(id);

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          未找到该应用
        </h1>
        <Link
          href="/"
          className="rounded-xl bg-amberSignal px-4 py-2 text-sm font-bold text-canvas"
        >
          返回 Atoms Lite 首页
        </Link>
      </div>
    );
  }

  const initialTrack: TrackId =
    sp.track === "A" || sp.track === "B"
      ? sp.track
      : project.selectedTrack || project.winnerTrack || "A";

  return <ShareClient project={project} initialTrack={initialTrack} />;
}
