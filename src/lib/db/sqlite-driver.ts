import fs from "node:fs";
import path from "node:path";
import type { ProjectRecord } from "@/lib/types";

export interface DbDriver {
  readonly name: "sqlite";
  getDbPath(): string;
  init(): Promise<void>;
  listProjects(): Promise<ProjectRecord[]>;
  getProject(id: string): Promise<ProjectRecord | null>;
  insertProject(record: ProjectRecord): Promise<void>;
  updateProject(record: ProjectRecord): Promise<void>;
  deleteProject(id: string): Promise<boolean>;
  syncPresets(presets: ProjectRecord[]): Promise<void>;
  getAppState(projectId: string, track: string): Promise<string | null>;
  saveAppState(projectId: string, track: string, stateJson: string): Promise<void>;
  countDailyLlmRuns(dayKey: string): Promise<number>;
  countIpLlmRunsSince(ip: string, sinceMs: number): Promise<number>;
  recordLlmRun(ip: string, dayKey: string): Promise<void>;
  findRecentCompletedByIdea(
    idea: string,
    excludeId: string,
    maxAgeMs: number,
  ): Promise<ProjectRecord | null>;
}

interface SqliteStatement {
  run(...params: unknown[]): { changes: number };
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Record<string, unknown>[];
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

function rowToProject(rawRow: Record<string, unknown>): ProjectRecord | null {
  const row = { ...rawRow };
  if (typeof row.data_json !== "string") return null;
  try {
    return JSON.parse(row.data_json) as ProjectRecord;
  } catch {
    return null;
  }
}

export class SqliteDbDriver implements DbDriver {
  readonly name = "sqlite" as const;
  private db: SqliteDatabase | null = null;
  private readonly dbPath: string;

  constructor(dbPath?: string) {
    this.dbPath =
      dbPath ||
      process.env.SQLITE_PATH?.trim() ||
      path.join(process.cwd(), "data", "atoms-lite.db");
  }

  getDbPath(): string {
    return this.dbPath;
  }

  async init(): Promise<void> {
    if (this.db) return;
    const dir = path.dirname(this.dbPath);
    fs.mkdirSync(dir, { recursive: true });

    const sqliteMod = (await import(
      /* webpackIgnore: true */ "node:sqlite"
    )) as { DatabaseSync: new (filename: string) => SqliteDatabase };

    const db = new sqliteMod.DatabaseSync(this.dbPath);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        is_preset INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        data_json TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_projects_sort
        ON projects (is_preset ASC, created_at DESC);

      CREATE TABLE IF NOT EXISTS app_states (
        project_id TEXT NOT NULL,
        track TEXT NOT NULL,
        state_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (project_id, track)
      );

      CREATE TABLE IF NOT EXISTS llm_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip TEXT NOT NULL,
        day_key TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_llm_usage_lookup
        ON llm_usage (day_key, ip, created_at);
    `);

    this.db = db;
  }

  private getDb(): SqliteDatabase {
    if (!this.db) throw new Error("SQLite driver not initialized");
    return this.db;
  }

  async listProjects(): Promise<ProjectRecord[]> {
    const rows = this.getDb()
      .prepare(
        "SELECT data_json FROM projects ORDER BY is_preset ASC, created_at DESC",
      )
      .all();
    const out: ProjectRecord[] = [];
    for (const r of rows) {
      const p = rowToProject(r);
      if (p) out.push(p);
    }
    return out;
  }

  async getProject(id: string): Promise<ProjectRecord | null> {
    const row = this.getDb()
      .prepare("SELECT data_json FROM projects WHERE id = ?")
      .get(id);
    return row ? rowToProject(row) : null;
  }

  async insertProject(record: ProjectRecord): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT OR REPLACE INTO projects (id, is_preset, created_at, updated_at, data_json) VALUES (?, ?, ?, ?, ?)",
      )
      .run(
        record.id,
        record.isPreset ? 1 : 0,
        record.createdAt,
        record.updatedAt,
        JSON.stringify(record),
      );
  }

  async updateProject(record: ProjectRecord): Promise<void> {
    this.getDb()
      .prepare(
        "UPDATE projects SET is_preset = ?, updated_at = ?, data_json = ? WHERE id = ?",
      )
      .run(
        record.isPreset ? 1 : 0,
        record.updatedAt,
        JSON.stringify(record),
        record.id,
      );
  }

  async deleteProject(id: string): Promise<boolean> {
    const db = this.getDb();
    const res = db.prepare("DELETE FROM projects WHERE id = ?").run(id);
    db.prepare("DELETE FROM app_states WHERE project_id = ?").run(id);
    return res.changes > 0;
  }

  async syncPresets(presets: ProjectRecord[]): Promise<void> {
    const db = this.getDb();
    const activeIds = new Set(presets.map((p) => p.id));
    const existingRows = db
      .prepare("SELECT id FROM projects WHERE is_preset = 1")
      .all();

    for (const rawRow of existingRows) {
      const row = { ...rawRow };
      if (typeof row.id === "string" && !activeIds.has(row.id)) {
        db.prepare("DELETE FROM projects WHERE id = ?").run(row.id);
        db.prepare("DELETE FROM app_states WHERE project_id = ?").run(row.id);
      }
    }

    for (const preset of presets) {
      await this.insertProject(preset);
    }
  }

  async getAppState(projectId: string, track: string): Promise<string | null> {
    const row = this.getDb()
      .prepare(
        "SELECT state_json FROM app_states WHERE project_id = ? AND track = ?",
      )
      .get(projectId, track);
    if (!row) return null;
    const normalized = { ...row };
    return typeof normalized.state_json === "string"
      ? normalized.state_json
      : null;
  }

  async saveAppState(
    projectId: string,
    track: string,
    stateJson: string,
  ): Promise<void> {
    this.getDb()
      .prepare(
        `INSERT INTO app_states (project_id, track, state_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(project_id, track)
         DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
      )
      .run(projectId, track, stateJson, Date.now());
  }

  async countDailyLlmRuns(dayKey: string): Promise<number> {
    const row = this.getDb()
      .prepare("SELECT COUNT(*) AS cnt FROM llm_usage WHERE day_key = ?")
      .get(dayKey);
    if (!row) return 0;
    const normalized = { ...row };
    return Number(normalized.cnt ?? 0);
  }

  async countIpLlmRunsSince(ip: string, sinceMs: number): Promise<number> {
    const row = this.getDb()
      .prepare(
        "SELECT COUNT(*) AS cnt FROM llm_usage WHERE ip = ? AND created_at >= ?",
      )
      .get(ip, sinceMs);
    if (!row) return 0;
    const normalized = { ...row };
    return Number(normalized.cnt ?? 0);
  }

  async recordLlmRun(ip: string, dayKey: string): Promise<void> {
    this.getDb()
      .prepare(
        "INSERT INTO llm_usage (ip, day_key, created_at) VALUES (?, ?, ?)",
      )
      .run(ip, dayKey, Date.now());
  }

  async findRecentCompletedByIdea(
    idea: string,
    excludeId: string,
    maxAgeMs: number,
  ): Promise<ProjectRecord | null> {
    const normalizedTarget = idea.trim().toLowerCase();
    const minTs = Date.now() - maxAgeMs;
    const rows = this.getDb()
      .prepare(
        "SELECT data_json FROM projects WHERE id != ? AND updated_at >= ? ORDER BY updated_at DESC LIMIT 30",
      )
      .all(excludeId, minTs);

    for (const r of rows) {
      const proj = rowToProject(r);
      if (
        proj &&
        proj.status === "completed" &&
        !proj.isPreset &&
        proj.trackA?.html &&
        proj.trackB?.html &&
        proj.idea.trim().toLowerCase() === normalizedTarget
      ) {
        return proj;
      }
    }
    return null;
  }
}
