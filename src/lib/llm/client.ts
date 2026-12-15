import type { RuntimeMode } from "@/lib/types";

export interface LlmMessage {
  role: "system" | "user";
  content: string;
}

export interface CompleteOptions {
  model?: string;
  signal?: AbortSignal;
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  onChunk?: (delta: string, totalChars: number) => void;
}

export interface CompleteResult {
  content: string;
  mode: Extract<RuntimeMode, "live" | "backup">;
  attempts: number;
}

export interface LlmRuntimeInfo {
  configured: boolean;
  primaryModel: string;
  primaryBaseUrl: string;
  hasBackup: boolean;
  mockForced: boolean;
}

export class LlmUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmUnavailableError";
  }
}

interface ProviderConfig {
  label: "live" | "backup";
  baseUrl: string;
  apiKey: string;
  model: string;
}

const DEFAULT_BASE_URL = "https://api.deepseek.com/v1";
const DEFAULT_MODEL = "deepseek-chat";
const DEFAULT_MAX_TOKENS = 65_536;
const MAX_CONCURRENT = 2;
const MAX_RETRIES = 3;

function parseEnvMaxTokens(): number | undefined {
  const raw = process.env.LLM_MAX_TOKENS?.trim();
  if (!raw) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 256 ? Math.floor(num) : undefined;
}

// Layer 1: In-process semaphore limiting concurrent upstream calls to 2
class Semaphore {
  private active = 0;
  private queue: (() => void)[] = [];

  async acquire(signal?: AbortSignal): Promise<() => void> {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    if (this.active < MAX_CONCURRENT) {
      this.active += 1;
      return () => this.release();
    }

    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        this.queue = this.queue.filter((fn) => fn !== grant);
        reject(new DOMException("Aborted", "AbortError"));
      };
      const grant = () => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      this.queue.push(grant);
    });

    this.active += 1;
    return () => this.release();
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.queue.shift();
    if (next) next();
  }
}

const upstreamSemaphore = new Semaphore();

function getProviders(modelOverride?: string): ProviderConfig[] {
  if (process.env.LLM_MOCK_MODE?.trim().toLowerCase() === "true") {
    return [];
  }

  const providers: ProviderConfig[] = [];
  const primaryKey = process.env.LLM_API_KEY?.trim();
  if (primaryKey) {
    providers.push({
      label: "live",
      baseUrl: (process.env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, ""),
      apiKey: primaryKey,
      model: modelOverride?.trim() || process.env.LLM_MODEL?.trim() || DEFAULT_MODEL,
    });
  }

  const backupKey = process.env.BACKUP_LLM_API_KEY?.trim();
  if (backupKey) {
    providers.push({
      label: "backup",
      baseUrl: (
        process.env.BACKUP_LLM_BASE_URL?.trim() ||
        process.env.LLM_BASE_URL?.trim() ||
        DEFAULT_BASE_URL
      ).replace(/\/+$/, ""),
      apiKey: backupKey,
      model:
        process.env.BACKUP_LLM_MODEL?.trim() ||
        modelOverride?.trim() ||
        process.env.LLM_MODEL?.trim() ||
        DEFAULT_MODEL,
    });
  }

  return providers;
}

export function getLlmRuntimeInfo(): LlmRuntimeInfo {
  const mockForced = process.env.LLM_MOCK_MODE?.trim().toLowerCase() === "true";
  const primaryKey = Boolean(process.env.LLM_API_KEY?.trim());
  const backupKey = Boolean(process.env.BACKUP_LLM_API_KEY?.trim());
  return {
    configured: !mockForced && (primaryKey || backupKey),
    primaryModel: process.env.LLM_MODEL?.trim() || DEFAULT_MODEL,
    primaryBaseUrl: (process.env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
      /\/+$/,
      "",
    ),
    hasBackup: !mockForced && backupKey,
    mockForced,
  };
}

class RetryableHttpError extends Error {
  readonly status: number;
  readonly retryAfterMs: number | null;

  constructor(status: number, message: string, retryAfterMs: number | null = null) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

function parseRetryAfter(headerVal: string | null): number | null {
  if (!headerVal) return null;
  const secs = Number(headerVal.trim());
  if (Number.isFinite(secs) && secs >= 0) {
    return Math.min(10_000, Math.round(secs * 1000));
  }
  const dateMs = Date.parse(headerVal);
  if (!Number.isNaN(dateMs)) {
    const diff = dateMs - Date.now();
    if (diff > 0) return Math.min(10_000, diff);
  }
  return null;
}

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(tid);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const tid = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function readStreamedResponse(
  response: Response,
  onChunk?: (delta: string, totalChars: number) => void,
): Promise<string> {
  if (!response.body) {
    throw new RetryableHttpError(502, "Empty response body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let fullContent = "";

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || !line.startsWith("data:")) return;
    const dataStr = line.slice(5).trim();
    if (dataStr === "[DONE]") return;
    try {
      const parsed = JSON.parse(dataStr) as {
        choices?: { delta?: { content?: string }; message?: { content?: string } }[];
      };
      const delta =
        parsed.choices?.[0]?.delta?.content ??
        parsed.choices?.[0]?.message?.content ??
        "";
      if (delta) {
        fullContent += delta;
        onChunk?.(delta, fullContent.length);
      }
    } catch {
      // Ignore partial or non-JSON keepalive frames
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      break;
    }
    buffer += decoder.decode(value, { stream: true });

    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }

  return fullContent.trim();
}

async function singleRequest(
  provider: ProviderConfig,
  messages: LlmMessage[],
  options: CompleteOptions,
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? 120_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("Upstream timeout")), timeoutMs);
  const onParentAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", onParentAbort, { once: true });

  const useStream = Boolean(options.onChunk);
  const resolvedMaxTokens = options.maxTokens ?? parseEnvMaxTokens() ?? DEFAULT_MAX_TOKENS;
  const payload: Record<string, unknown> = {
    model: provider.model,
    messages,
    temperature: options.temperature ?? 0.65,
    max_tokens: resolvedMaxTokens,
    stream: useStream,
  };
  if (options.json) {
    payload.response_format = { type: "json_object" };
  }
  if (
    process.env.LLM_ENABLE_THINKING?.trim().toLowerCase() !== "true" &&
    /deepseek/i.test(provider.model)
  ) {
    payload.thinking = { type: "disabled" };
  }

  const endpoint = `${provider.baseUrl}/chat/completions`;
  const sendPost = () =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

  try {
    let response = await sendPost();

    // Compatibility fallback for gateways that reject response_format, thinking, or high max_tokens
    if (
      !response.ok &&
      response.status === 400 &&
      (payload.response_format || payload.thinking || payload.max_tokens !== undefined)
    ) {
      const body = await response.text();
      let adjusted = false;
      if (payload.response_format && /response_format|json_object/i.test(body)) {
        delete payload.response_format;
        adjusted = true;
      }
      if (payload.thinking && /thinking/i.test(body)) {
        delete payload.thinking;
        adjusted = true;
      }
      if (payload.max_tokens !== undefined && /max_tokens/i.test(body)) {
        const rangeMatch = body.match(/\[\s*\d+\s*,\s*(\d+)\s*\]/);
        const cap = rangeMatch ? Number(rangeMatch[1]) : NaN;
        if (Number.isFinite(cap) && cap >= 1024 && cap < Number(payload.max_tokens)) {
          payload.max_tokens = cap;
        } else {
          delete payload.max_tokens;
        }
        adjusted = true;
      }
      if (adjusted) {
        response = await sendPost();
      } else {
        throw new Error(`HTTP ${response.status}: ${body.slice(0, 180)}`);
      }
    }

    if (!response.ok) {
      const body = await response.text();
      const retryable = [429, 500, 502, 503, 504].includes(response.status);
      const msg = `HTTP ${response.status}: ${body.slice(0, 180)}`;
      if (retryable) {
        throw new RetryableHttpError(
          response.status,
          msg,
          parseRetryAfter(response.headers.get("retry-after")),
        );
      }
      throw new Error(msg);
    }

    const contentType = response.headers.get("content-type") || "";
    if (useStream && contentType.includes("text/event-stream")) {
      const text = await readStreamedResponse(response, options.onChunk);
      if (!text) throw new RetryableHttpError(502, "Empty streamed response");
      return text;
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new RetryableHttpError(502, "Empty LLM choice content");
    options.onChunk?.(content, content.length);
    return content;
  } catch (err) {
    if (options.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    if (err instanceof RetryableHttpError) throw err;
    if (err instanceof Error && (err.name === "AbortError" || /timeout|fetch failed|network/i.test(err.message))) {
      throw new RetryableHttpError(504, err.message);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onParentAbort);
  }
}

export async function complete(
  messages: LlmMessage[],
  options: CompleteOptions = {},
): Promise<CompleteResult> {
  const providers = getProviders(options.model);
  if (providers.length === 0) {
    throw new LlmUnavailableError("未配置可用 LLM_API_KEY 或已启用演示模式");
  }

  let totalAttempts = 0;
  let lastError: unknown = null;

  for (const provider of providers) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      if (options.signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      totalAttempts += 1;

      const release = await upstreamSemaphore.acquire(options.signal);
      try {
        const content = await singleRequest(provider, messages, options);
        return {
          content,
          mode: provider.label,
          attempts: totalAttempts,
        };
      } catch (err) {
        lastError = err;
        if (options.signal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        const canRetry =
          err instanceof RetryableHttpError && attempt < MAX_RETRIES;
        if (!canRetry) break;

        const baseDelay = err.retryAfterMs ?? 1000 * Math.pow(2, attempt);
        const jitter = Math.floor(Math.random() * 350);
        await sleepAbortable(baseDelay + jitter, options.signal);
      } finally {
        release();
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("上游大模型调用失败");
}
