/**
 * Application event system for Claw-Man.
 *
 * Tracks real actions: mission lifecycle, agent changes, health transitions.
 * Events are stored in ~/.claw-man/events.json and served by the feed API.
 */
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";

const DIR = join(process.env.HOME || "/tmp", ".claw-man");
const EVENTS_FILE = join(DIR, "events.json");
const MAX_EVENTS = 200; // Keep last 200 events

export interface AppEvent {
  id: string;
  timestamp: number;
  type:
    | "mission_created"
    | "mission_dispatched"
    | "mission_completed"
    | "mission_failed"
    | "mission_status_changed"
    | "mission_deleted"
    | "agent_added"
    | "agent_removed"
    | "health_changed"
    | "agent_activity"; // from LLM-classified logs
  agent: string; // agent id or "system"
  icon: string; // lucide icon hint
  content: string; // human-readable summary
  meta?: Record<string, unknown>; // optional extra data
}

/**
 * Load all stored events.
 */
export async function loadEvents(): Promise<AppEvent[]> {
  try {
    const raw = await readFile(EVENTS_FILE, "utf-8");
    return JSON.parse(raw) as AppEvent[];
  } catch {
    return [];
  }
}

/**
 * Save events (replaces entire file).
 */
async function saveEvents(events: AppEvent[]): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(EVENTS_FILE, JSON.stringify(events, null, 2));
}

/**
 * Append a new event. Trims to MAX_EVENTS.
 */
export async function emit(
  type: AppEvent["type"],
  agent: string,
  content: string,
  icon: string,
  meta?: Record<string, unknown>
): Promise<AppEvent> {
  const event: AppEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    type,
    agent,
    content,
    icon,
    meta,
  };

  const events = await loadEvents();
  events.push(event);

  // Trim to keep only the latest
  const trimmed = events.slice(-MAX_EVENTS);
  await saveEvents(trimmed);

  return event;
}

/**
 * Batch-append multiple events (used by LLM classifier).
 */
export async function emitBatch(
  newEvents: Omit<AppEvent, "id" | "timestamp">[]
): Promise<void> {
  const events = await loadEvents();

  for (const e of newEvents) {
    events.push({
      ...e,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    });
  }

  const trimmed = events.slice(-MAX_EVENTS);
  await saveEvents(trimmed);
}
