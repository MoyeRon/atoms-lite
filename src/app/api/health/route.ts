import { getDbDriverName, listProjectSummaries } from "@/lib/db";
import { getLlmRuntimeInfo } from "@/lib/llm/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Touch DB initialization so health reports live driver readiness
    await listProjectSummaries();
    return Response.json({
      ok: true,
      db: getDbDriverName(),
      llm: getLlmRuntimeInfo(),
      timestamp: Date.now(),
    });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        db: getDbDriverName(),
        llm: getLlmRuntimeInfo(),
        error: err instanceof Error ? err.message : "Health check failed",
        timestamp: Date.now(),
      },
      { status: 500 },
    );
  }
}
