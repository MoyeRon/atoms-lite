import type { ProjectRecord, ProjectSummary, TrackId } from "@/lib/types";
import { PostgresDbDriver } from "@/lib/db/pg-driver";
import { SqliteDbDriver, type DbDriver } from "@/lib/db/sqlite-driver";

declare global {
  // eslint-disable-next-line no-var
  var __atomsDbInitPromise: Promise<DbDriver> | undefined;
  // eslint-disable-next-line no-var
  var __atomsDbDriverName: "sqlite" | "postgresql" | undefined;
}

async function initDriver(): Promise<DbDriver> {
  const pgUrl = process.env.DATABASE_URL?.trim();
  const usePg = Boolean(pgUrl && /^postgres(ql)?:\/\//i.test(pgUrl));
  const driver: DbDriver = usePg
    ? new PostgresDbDriver(pgUrl!)
    : new SqliteDbDriver();

  await driver.init();
  globalThis.__atomsDbDriverName = driver.name;

  // Seed 4 showcase presets if they don't exist yet
  const existing = await driver.listProjects();
  const existingIds = new Set(existing.map((p) => p.id));

  const { buildPresetProjects } = await import("@/lib/templates/presets");
  const presets = buildPresetProjects();
  for (const preset of presets) {
    if (!existingIds.has(preset.id)) {
      await driver.insertProject(preset);
    }
  }

  return driver;
}

async function getDb(): Promise<DbDriver> {
  if (!globalThis.__atomsDbInitPromise) {
    globalThis.__atomsDbInitPromise = initDriver().catch((err) => {
      globalThis.__atomsDbInitPromise = undefined;
      throw err;
    });
  }
  return globalThis.__atomsDbInitPromise;
}

export function getDbDriverName(): "sqlite" | "postgresql" {
  if (globalThis.__atomsDbDriverName) return globalThis.__atomsDbDriverName;
  const pgUrl = process.env.DATABASE_URL?.trim();
  return pgUrl && /^postgres(ql)?:\/\//i.test(pgUrl) ? "postgresql" : "sqlite";
}

export function toProjectSummary(p: ProjectRecord): ProjectSummary {
  return {
    id: p.id,
    idea: p.idea,
    title: p.title,
    tagline: p.tagline,
    category: p.category,
    status: p.status,
    runtimeMode: p.runtimeMode,
    winnerTrack: p.winnerTrack,
    selectedTrack: p.selectedTrack,
    prd: p.prd,
    judge: p.judge,
    isPreset: p.isPreset,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    trackAScore: p.judge?.trackA.total ?? null,
    trackBScore: p.judge?.trackB.total ?? null,
    trackAMode: p.trackA?.mode ?? null,
    trackBMode: p.trackB?.mode ?? null,
    logCount: p.logs.length,
  };
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const db = await getDb();
  return db.listProjects();
}

export async function listProjectSummaries(): Promise<ProjectSummary[]> {
  const all = await listProjects();
  return all.map(toProjectSummary);
}

export async function getProject(id: string): Promise<ProjectRecord | null> {
  const db = await getDb();
  return db.getProject(id);
}

export async function createProject(record: ProjectRecord): Promise<ProjectRecord> {
  const db = await getDb();
  await db.insertProject(record);
  return record;
}

export async function updateProject(
  id: string,
  updater: (current: ProjectRecord) => ProjectRecord,
): Promise<ProjectRecord | null> {
  const db = await getDb();
  const current = await db.getProject(id);
  if (!current) return null;
  const next = updater(current);
  next.updatedAt = Date.now();
  await db.updateProject(next);
  return next;
}

export async function deleteProject(id: string): Promise<boolean> {
  const db = await getDb();
  return db.deleteProject(id);
}

export async function getAppState(
  projectId: string,
  track: TrackId,
): Promise<unknown | null> {
  const db = await getDb();
  const raw = await db.getAppState(projectId, track);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export async function saveAppState(
  projectId: string,
  track: TrackId,
  state: unknown,
): Promise<void> {
  const db = await getDb();
  await db.saveAppState(projectId, track, JSON.stringify(state));
}
