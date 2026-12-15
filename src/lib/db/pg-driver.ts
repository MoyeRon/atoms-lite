import { Pool } from "pg";
import type { ProjectRecord } from "@/lib/types";
import type { DbDriver } from "@/lib/db/sqlite-driver";

export class PostgresDbDriver implements DbDriver {
  readonly name = "postgresql" as const;
  private pool: Pool | null = null;
  private readonly connectionString: string;

  constructor(connectionString: string) {
    this.connectionString = connectionString;
  }

  async init(): Promise<void> {
    if (this.pool) return;
    const useSsl =
      !/localhost|127\.0\.0\.1|\/cloudsql\//i.test(this.connectionString) &&
      process.env.PGSSLMODE !== "disable";

    const pool = new Pool({
      connectionString: this.connectionString,
      max: 5,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        is_preset BOOLEAN NOT NULL DEFAULT FALSE,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        data_json TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_projects_sort
        ON projects (is_preset ASC, created_at DESC);

      CREATE TABLE IF NOT EXISTS app_states (
        project_id TEXT NOT NULL,
        track TEXT NOT NULL,
        state_json TEXT NOT NULL,
        updated_at BIGINT NOT NULL,
        PRIMARY KEY (project_id, track)
      );
    `);

    this.pool = pool;
  }

  private getPool(): Pool {
    if (!this.pool) throw new Error("PostgreSQL driver not initialized");
    return this.pool;
  }

  async listProjects(): Promise<ProjectRecord[]> {
    const res = await this.getPool().query<{ data_json: string }>(
      "SELECT data_json FROM projects ORDER BY is_preset ASC, created_at DESC",
    );
    const out: ProjectRecord[] = [];
    for (const row of res.rows) {
      try {
        out.push(JSON.parse(row.data_json) as ProjectRecord);
      } catch {
        // Ignore malformed row
      }
    }
    return out;
  }

  async getProject(id: string): Promise<ProjectRecord | null> {
    const res = await this.getPool().query<{ data_json: string }>(
      "SELECT data_json FROM projects WHERE id = $1",
      [id],
    );
    if (!res.rows[0]) return null;
    try {
      return JSON.parse(res.rows[0].data_json) as ProjectRecord;
    } catch {
      return null;
    }
  }

  async insertProject(record: ProjectRecord): Promise<void> {
    await this.getPool().query(
      `INSERT INTO projects (id, is_preset, created_at, updated_at, data_json)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT(id) DO UPDATE SET
         is_preset = excluded.is_preset,
         updated_at = excluded.updated_at,
         data_json = excluded.data_json`,
      [
        record.id,
        record.isPreset,
        record.createdAt,
        record.updatedAt,
        JSON.stringify(record),
      ],
    );
  }

  async updateProject(record: ProjectRecord): Promise<void> {
    await this.getPool().query(
      "UPDATE projects SET is_preset = $1, updated_at = $2, data_json = $3 WHERE id = $4",
      [
        record.isPreset,
        record.updatedAt,
        JSON.stringify(record),
        record.id,
      ],
    );
  }

  async deleteProject(id: string): Promise<boolean> {
    const res = await this.getPool().query("DELETE FROM projects WHERE id = $1", [id]);
    await this.getPool().query("DELETE FROM app_states WHERE project_id = $1", [id]);
    return (res.rowCount ?? 0) > 0;
  }

  async getAppState(projectId: string, track: string): Promise<string | null> {
    const res = await this.getPool().query<{ state_json: string }>(
      "SELECT state_json FROM app_states WHERE project_id = $1 AND track = $2",
      [projectId, track],
    );
    return res.rows[0]?.state_json ?? null;
  }

  async saveAppState(
    projectId: string,
    track: string,
    stateJson: string,
  ): Promise<void> {
    await this.getPool().query(
      `INSERT INTO app_states (project_id, track, state_json, updated_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT(project_id, track)
       DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
      [projectId, track, stateJson, Date.now()],
    );
  }
}
