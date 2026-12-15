import {
  countDailyLlmRuns,
  countIpLlmRunsSince,
  recordLlmRun,
} from "@/lib/db";

const DEFAULT_DAILY_LIMIT = 30;
const DEFAULT_IP_HOURLY_LIMIT = 4;
const ONE_HOUR_MS = 60 * 60 * 1000;

function parseLimit(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

export function getQuotaLimits(): {
  dailyLimit: number;
  ipHourlyLimit: number;
} {
  return {
    dailyLimit: parseLimit(process.env.DAILY_LLM_LIMIT, DEFAULT_DAILY_LIMIT),
    ipHourlyLimit: parseLimit(
      process.env.IP_HOURLY_LLM_LIMIT,
      DEFAULT_IP_HOURLY_LIMIT,
    ),
  };
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function extractClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export interface QuotaSnapshot {
  dailyLimit: number;
  dailyUsed: number;
  ipHourlyLimit: number;
}

export async function getQuotaSnapshot(): Promise<QuotaSnapshot> {
  const { dailyLimit, ipHourlyLimit } = getQuotaLimits();
  const dailyUsed = await countDailyLlmRuns(todayKey());
  return { dailyLimit, dailyUsed, ipHourlyLimit };
}

export interface QuotaCheckResult {
  allowed: boolean;
  reason?: string;
  dailyUsed: number;
  dailyLimit: number;
  ipUsed: number;
  ipHourlyLimit: number;
}

/**
 * Checks per-IP hourly limit and site-wide daily limit.
 * Never throws HTTP 429/500 — when exceeded, returns allowed=false so the
 * orchestrator cleanly degrades to DEMO fallback mode.
 */
export async function checkAndConsumeLlmQuota(
  ip: string,
): Promise<QuotaCheckResult> {
  const { dailyLimit, ipHourlyLimit } = getQuotaLimits();
  const day = todayKey();
  const since = Date.now() - ONE_HOUR_MS;

  const [dailyUsed, ipUsed] = await Promise.all([
    countDailyLlmRuns(day),
    countIpLlmRunsSince(ip, since),
  ]);

  if (dailyLimit <= 0 || dailyUsed >= dailyLimit) {
    return {
      allowed: false,
      reason: `全站今日实时模型配额已达上限（${dailyUsed}/${dailyLimit}），已自动切换演示兜底模式完成交付`,
      dailyUsed,
      dailyLimit,
      ipUsed,
      ipHourlyLimit,
    };
  }

  if (ipHourlyLimit <= 0 || ipUsed >= ipHourlyLimit) {
    return {
      allowed: false,
      reason: `当前访客近 1 小时实时模型次数已达上限（${ipUsed}/${ipHourlyLimit}），已自动切换演示兜底模式完成交付`,
      dailyUsed,
      dailyLimit,
      ipUsed,
      ipHourlyLimit,
    };
  }

  await recordLlmRun(ip, day);

  return {
    allowed: true,
    dailyUsed: dailyUsed + 1,
    dailyLimit,
    ipUsed: ipUsed + 1,
    ipHourlyLimit,
  };
}
