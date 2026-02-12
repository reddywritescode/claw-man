/**
 * Server-side: execute openclaw CLI commands and return parsed output.
 */
import { exec } from "child_process";
import { promisify } from "util";
import { join } from "path";
const run = promisify(exec);

const HOME = process.env.HOME || "/tmp";
const ENV = {
  ...process.env,
  PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin`,
  NO_COLOR: "1",
  FORCE_COLOR: "0",
};

export async function cli(args: string, timeout = 30_000) {
  const { stdout } = await run(`openclaw ${args}`, { timeout, maxBuffer: 2 * 1024 * 1024, env: ENV });
  return stdout.trim();
}

export async function cliJson<T>(args: string, timeout = 30_000): Promise<T> {
  const raw = await cli(`${args} --json`, timeout);
  return JSON.parse(raw) as T;
}

// ── Sessions helpers ──────────────────────────────────────────

export interface SessionEntry {
  key: string;
  kind: string;
  updatedAt: number;
  ageMs: number;
  sessionId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
  contextTokens: number;
}

export interface SessionsResult {
  path: string;
  count: number;
  sessions: SessionEntry[];
}

/** Fetch sessions for a single agent by pointing at its session store */
export async function getAgentSessions(agentId: string): Promise<SessionsResult> {
  const store = join(HOME, `.openclaw/agents/${agentId}/sessions/sessions.json`);
  return cliJson<SessionsResult>(`sessions --store "${store}"`);
}

/** Fetch sessions for ALL agents in parallel (each agent has its own store) */
export async function getAllAgentSessions(
  agentIds: string[]
): Promise<Record<string, SessionsResult>> {
  const out: Record<string, SessionsResult> = {};
  const settled = await Promise.allSettled(
    agentIds.map(async (id) => ({ id, data: await getAgentSessions(id) }))
  );
  for (const r of settled) {
    if (r.status === "fulfilled") out[r.value.id] = r.value.data;
  }
  return out;
}

// ── Telegram notifications ──────────────────────────────────

/** Resolve the Telegram bot token from OpenClaw config */
async function getTelegramConfig(): Promise<{ botToken: string } | null> {
  try {
    const raw = await cli("config get channels.telegram");
    const cfg = JSON.parse(raw);
    if (cfg.botToken) return { botToken: cfg.botToken };
  } catch { /* */ }
  return null;
}

/** Discover the chat ID by fetching recent bot updates, or use cached value */
let _cachedChatId: string | null = null;
const CHAT_ID_FILE = join(HOME, ".claw-man/telegram-chat-id");

async function getTelegramChatId(botToken: string): Promise<string | null> {
  // Check cache
  if (_cachedChatId) return _cachedChatId;

  // Check file cache
  try {
    const { readFileSync } = require("fs");
    const saved = readFileSync(CHAT_ID_FILE, "utf-8").trim();
    if (saved) { _cachedChatId = saved; return saved; }
  } catch { /* */ }

  // Discover from Telegram API
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/getUpdates?limit=10&offset=-10`
    );
    const data = await res.json();
    if (data.result?.length) {
      // Get the most recent private chat
      for (const update of data.result.reverse()) {
        const chat = update.message?.chat || update.my_chat_member?.chat;
        if (chat?.type === "private") {
          _cachedChatId = String(chat.id);
          // Persist
          try {
            const { writeFileSync, mkdirSync } = require("fs");
            mkdirSync(join(HOME, ".claw-man"), { recursive: true });
            writeFileSync(CHAT_ID_FILE, _cachedChatId);
          } catch { /* */ }
          return _cachedChatId;
        }
      }
    }
  } catch { /* */ }
  return null;
}

/**
 * Send a notification directly to Telegram via Bot API.
 * Much simpler and more reliable than going through the agent.
 * Fire-and-forget: errors are logged but never thrown.
 */
export async function notifyTelegram(message: string): Promise<void> {
  try {
    const cfg = await getTelegramConfig();
    if (!cfg) { console.error("[telegram] No bot token configured"); return; }

    const chatId = await getTelegramChatId(cfg.botToken);
    if (!chatId) {
      console.error("[telegram] No chat ID found. Send a message to the bot first.");
      return;
    }

    const res = await fetch(
      `https://api.telegram.org/bot${cfg.botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "Markdown",
          disable_web_page_preview: true,
        }),
      }
    );
    const data = await res.json();
    if (!data.ok) {
      // Retry without Markdown in case of parse errors
      await fetch(
        `https://api.telegram.org/bot${cfg.botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            disable_web_page_preview: true,
          }),
        }
      );
    }
  } catch (err) {
    console.error("[telegram] Failed:", String(err).slice(0, 200));
  }
}
