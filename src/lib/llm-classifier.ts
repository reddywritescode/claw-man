/**
 * LLM-powered log classifier.
 *
 * Periodically scans gateway logs for entries that didn't match the allowlist,
 * sends them to an OpenClaw agent for classification, and stores the results
 * as application events.
 *
 * This runs at most once per 60 seconds and only when there are unclassified entries.
 */
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { cli } from "./cli";
import { emit } from "./events";

const DIR = join(process.env.HOME || "/tmp", ".claw-man");
const STATE_FILE = join(DIR, "feed-state.json");
const MIN_INTERVAL_MS = 60_000; // 60 seconds between LLM calls

interface FeedState {
  lastClassifiedAt: number; // timestamp of last LLM run
  lastLogTimestamp: string; // watermark: last processed log timestamp
}

async function loadState(): Promise<FeedState> {
  try {
    return JSON.parse(await readFile(STATE_FILE, "utf-8"));
  } catch {
    return { lastClassifiedAt: 0, lastLogTimestamp: "" };
  }
}

async function saveState(state: FeedState): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

/**
 * Strip JSON subsystem prefix from --plain log format.
 */
function stripSubsystemJson(rest: string): string {
  return rest.replace(/^\{[^}]*\}\s*/g, "").trim();
}

/**
 * Check if enough time has passed since the last LLM classification run.
 */
export async function shouldRunClassifier(): Promise<boolean> {
  const state = await loadState();
  return Date.now() - state.lastClassifiedAt > MIN_INTERVAL_MS;
}

/**
 * Run the LLM classifier on recent unmatched log entries.
 *
 * Returns the number of new events generated.
 */
export async function runClassifier(): Promise<number> {
  const state = await loadState();

  // Rate limit
  if (Date.now() - state.lastClassifiedAt < MIN_INTERVAL_MS) {
    return 0;
  }

  try {
    // Get recent logs
    const raw = await cli("logs --limit 50 --plain", 15_000);
    const lines = raw
      .split("\n")
      .filter(
        (l) =>
          l.trim() &&
          !l.startsWith("Log file:") &&
          !l.startsWith("Log tail")
      );

    // Parse and filter to entries after our watermark
    const unclassified: string[] = [];
    let latestTimestamp = state.lastLogTimestamp;

    for (const line of lines) {
      const m = line.match(
        /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z?)\s+(\w+)\s+(\S+)\s+(.*)/
      );
      if (!m) continue;
      const [, timestamp, level, , rawRest] = m;

      // Skip debug/trace
      if (level === "debug" || level === "trace") continue;

      // Skip entries we already processed
      if (timestamp <= state.lastLogTimestamp) continue;

      // Track latest
      if (timestamp > latestTimestamp) latestTimestamp = timestamp;

      // Clean the content
      const rest = stripSubsystemJson(rawRest);

      // Skip obviously boring patterns
      if (
        /plugin.*register.*skipped/i.test(rest) ||
        /invalid-handshake/i.test(rest) ||
        /closed before connect/i.test(rest) ||
        /AbortError/i.test(rest) ||
        /^\s*$/.test(rest) ||
        rest.length < 10
      ) {
        continue;
      }

      unclassified.push(`[${timestamp}] ${level} ${rest.slice(0, 200)}`);
    }

    // Update watermark even if no entries to classify
    state.lastClassifiedAt = Date.now();
    state.lastLogTimestamp = latestTimestamp || state.lastLogTimestamp;
    await saveState(state);

    // If nothing to classify, we're done
    if (unclassified.length === 0) {
      return 0;
    }

    // Cap the batch to avoid huge prompts
    const batch = unclassified.slice(-15);

    // Build LLM prompt
    const prompt = `You are a log classifier for an AI agent dashboard called Claw-Man.
Below are gateway log entries. For each, decide if a dashboard user would find it interesting.

Rules:
- SHOW: agent starting/finishing tasks, tool calls, incoming/outgoing messages, errors that affect tasks, webhook triggers, cron executions
- HIDE: infrastructure noise, health checks, config reloads, connection details, heartbeats, internal errors users can't act on

Return ONLY a JSON array. Each element: {"show": true/false, "summary": "short human-readable text", "type": "agent|channel|error|system", "agent": "agent-name-or-system"}

Log entries:
${batch.map((l, i) => `${i + 1}. ${l}`).join("\n")}

Return JSON array only, no markdown fences.`;

    // Call the LLM via OpenClaw agent
    const result = await cli(
      `agent --agent main --message "${prompt.replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`,
      60_000
    );

    // Try to parse the LLM response as JSON
    let classified: Array<{
      show: boolean;
      summary: string;
      type: string;
      agent: string;
    }> = [];

    try {
      // Extract JSON from response (LLM might wrap it in markdown)
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        classified = JSON.parse(jsonMatch[0]);
      }
    } catch {
      // LLM didn't return valid JSON — skip this round
      return 0;
    }

    // Emit events for show=true entries
    let count = 0;
    const iconMap: Record<string, string> = {
      agent: "bot",
      channel: "radio",
      error: "alert",
      system: "terminal",
    };

    for (const item of classified) {
      if (item.show && item.summary) {
        await emit(
          "agent_activity",
          item.agent || "system",
          item.summary,
          iconMap[item.type] || "terminal",
          { source: "llm-classifier" }
        );
        count++;
      }
    }

    return count;
  } catch {
    // If anything fails (LLM timeout, parse error), silently skip
    // Update the timestamp so we don't retry immediately
    state.lastClassifiedAt = Date.now();
    await saveState(state);
    return 0;
  }
}
