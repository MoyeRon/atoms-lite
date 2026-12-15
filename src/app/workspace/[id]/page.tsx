import Link from "next/link";
import { getProject } from "@/lib/db";
import { WorkspaceClient } from "@/components/workspace-client";

export const dynamic = "force-dynamic";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          未找到该赛马项目
        </h1>
        <p className="text-sm text-slate-400">
          该项目可能已被删除或链接有误。
        </p>
        <Link
          href="/"
          className="rounded-xl bg-amberSignal px-4 py-2 text-sm font-bold text-canvas"
        >
          返回 Atoms Lite 首页
        </Link>
      </div>
    );
  }

  return <WorkspaceClient initialProject={project} />;
}
