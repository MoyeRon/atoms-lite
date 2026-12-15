import { getDbDriverName, getSqlitePath, listProjectSummaries } from "@/lib/db";
import { getLlmRuntimeInfo } from "@/lib/llm/client";
import { getQuotaSnapshot } from "@/lib/llm/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await listProjectSummaries();
    const quota = await getQuotaSnapshot();
    return Response.json({
      ok: true,
      db: getDbDriverName(),
      dbPath: getSqlitePath(),
      llm: getLlmRuntimeInfo(),
      quota,
      timestamp: Date.now(),
    });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        db: getDbDriverName(),
        dbPath: getSqlitePath(),
        llm: getLlmRuntimeInfo(),
        error: err instanceof Error ? err.message : "Health check failed",
        timestamp: Date.now(),
      },
      { status: 500 },
    );
  }
}
