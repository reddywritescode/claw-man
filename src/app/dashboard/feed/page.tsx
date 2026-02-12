"use client";

import { useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  RefreshCw, Pause, Play, CheckCircle2, PlayCircle, AlertCircle,
  Wrench, Inbox, Send, Radio, Heart, Clock, Zap, Terminal,
  MessageSquare, Filter, Plus, Trash2, Eye, ArrowRight,
  UserPlus, UserMinus, Bot,
} from "lucide-react";

interface FeedEvent {
  id: string; timestamp: number; level: string;
  type: string; icon: string; agent: string; content: string;
}

/* ── Icon and color maps ───────────────────────────── */

const ICON_MAP: Record<string, React.ReactNode> = {
  check: <CheckCircle2 className="w-4 h-4" />,
  play: <PlayCircle className="w-4 h-4" />,
  alert: <AlertCircle className="w-4 h-4" />,
  wrench: <Wrench className="w-4 h-4" />,
  inbox: <Inbox className="w-4 h-4" />,
  send: <Send className="w-4 h-4" />,
  radio: <Radio className="w-4 h-4" />,
  heart: <Heart className="w-4 h-4" />,
  clock: <Clock className="w-4 h-4" />,
  globe: <Zap className="w-4 h-4" />,
  key: <Zap className="w-4 h-4" />,
  terminal: <Terminal className="w-4 h-4" />,
  bot: <Bot className="w-4 h-4" />,
  "alert-triangle": <AlertCircle className="w-4 h-4" />,
  plus: <Plus className="w-4 h-4" />,
  trash: <Trash2 className="w-4 h-4" />,
  eye: <Eye className="w-4 h-4" />,
  "arrow-right": <ArrowRight className="w-4 h-4" />,
  "user-plus": <UserPlus className="w-4 h-4" />,
  "user-minus": <UserMinus className="w-4 h-4" />,
};

const TYPE_COLOR: Record<string, string> = {
  agent_running: "text-[#ca8a04]",
  agent_complete: "text-[#16a34a]",
  tool_call: "text-[#7c3aed]",
  llm_call: "text-[#6b6560]",
  message_in: "text-[#2563eb]",
  message_out: "text-[#2563eb]",
  channel: "text-[#2563eb]",
  error: "text-[#dc2626]",
  warning: "text-[#ca8a04]",
  heartbeat: "text-[#9b9590]",
  cron: "text-[#6b6560]",
  webhook: "text-[#e85d25]",
  session: "text-[#7c3aed]",
  agent: "text-[#ca8a04]",
  mission_created: "text-[#2563eb]",
  mission_dispatched: "text-[#e85d25]",
  mission_completed: "text-[#16a34a]",
  mission_failed: "text-[#dc2626]",
  mission_status_changed: "text-[#ca8a04]",
  mission_deleted: "text-[#9b9590]",
  agent_added: "text-[#16a34a]",
  agent_removed: "text-[#dc2626]",
  agent_activity: "text-[#ca8a04]",
  health_changed: "text-[#2563eb]",
  system: "text-[#9b9590]",
};

const TYPE_BG: Record<string, string> = {
  agent_complete: "bg-[#f0fdf4] border-[#bbf7d0]",
  agent_running: "bg-[#fefce8] border-[#fef08a]",
  tool_call: "bg-[#faf5ff] border-[#ddd6fe]",
  message_in: "bg-[#eff6ff] border-[#bfdbfe]",
  message_out: "bg-[#eff6ff] border-[#bfdbfe]",
  channel: "bg-[#eff6ff] border-[#bfdbfe]",
  error: "bg-[#fef2f2] border-[#fecaca]",
  warning: "bg-[#fefce8] border-[#fef08a]",
  mission_created: "bg-[#eff6ff] border-[#bfdbfe]",
  mission_dispatched: "bg-[#fff3ed] border-[#fed7aa]",
  mission_completed: "bg-[#f0fdf4] border-[#bbf7d0]",
  mission_failed: "bg-[#fef2f2] border-[#fecaca]",
  mission_status_changed: "bg-[#fefce8] border-[#fef08a]",
  agent_added: "bg-[#f0fdf4] border-[#bbf7d0]",
  agent_removed: "bg-[#fef2f2] border-[#fecaca]",
  agent_activity: "bg-[#fefce8] border-[#fef08a]",
};

const FILTER_TYPES = [
  { key: "all", label: "All" },
  { key: "missions", label: "Missions" },
  { key: "agents", label: "Agents" },
  { key: "tool_call", label: "Tools" },
  { key: "channel", label: "Channel" },
  { key: "message_in", label: "Messages" },
  { key: "error", label: "Errors" },
  { key: "system", label: "System" },
];

export default function FeedPage() {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (paused) return;
    try {
      const r = await fetch("/api/feed");
      const d = await r.json();
      setEvents(d.events || []);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [paused]);

  useEffect(() => {
    load();
    const i = setInterval(load, 5_000);
    return () => clearInterval(i);
  }, [load]);

  // Get unique agent names for filter
  const agentNames = [...new Set(events.map((e) => e.agent))].filter((a) => a !== "system");

  // Apply filters
  let filtered = events;
  if (filter !== "all") {
    if (filter === "missions") {
      filtered = filtered.filter((e) => e.type.startsWith("mission_"));
    } else if (filter === "agents") {
      filtered = filtered.filter((e) => e.type.startsWith("agent_") || e.type === "llm_call");
    } else {
      filtered = filtered.filter((e) => e.type === filter);
    }
  }
  if (agentFilter) {
    filtered = filtered.filter((e) => e.agent === agentFilter);
  }

  if (loading)
    return (
      <div className="flex items-center justify-center h-[calc(100vh-52px)]">
        <RefreshCw className="w-5 h-5 text-[#e85d25] animate-spin" />
      </div>
    );

  return (
    <div className="p-6 max-w-[900px] mx-auto anim-fade">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[22px] font-bold text-[#1a1a1a] tracking-tight">Live Feed</h1>
          <p className="text-[13px] text-[#9b9590] mt-1">
            Real-time activity from your OpenClaw gateway.
          </p>
        </div>
        <button
          onClick={() => setPaused(!paused)}
          className={cn(
            "btn text-[12px] py-1.5 px-3.5",
            paused
              ? "bg-[#fef2f2] text-[#dc2626] border border-[#fecaca]"
              : "bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0]"
          )}
        >
          {paused ? (
            <><Pause className="w-3.5 h-3.5" /> Paused</>
          ) : (
            <><Play className="w-3.5 h-3.5" /> Live</>
          )}
        </button>
      </div>

      {/* Filters row */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-1 text-[#9b9590]">
          <Filter className="w-3.5 h-3.5" />
        </div>

        {/* Type filters */}
        <div className="flex items-center gap-1 flex-wrap">
          {FILTER_TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(filter === t.key ? "all" : t.key)}
              className={cn(
                "text-[11px] font-semibold py-1 px-2.5 rounded-md transition-all",
                filter === t.key
                  ? "bg-[#e85d25] text-white shadow-sm"
                  : "bg-[#f5f2ee] text-[#9b9590] hover:text-[#6b6560] hover:bg-[#f0ece7]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Agent filter pills */}
        {agentNames.length > 0 && (
          <>
            <div className="w-px h-5 bg-[#e8e4de]" />
            <div className="flex items-center gap-1 flex-wrap">
              {agentNames.map((name) => (
                <button
                  key={name}
                  onClick={() => setAgentFilter(agentFilter === name ? null : name)}
                  className={cn(
                    "text-[11px] font-semibold py-1 px-2.5 rounded-full transition-all",
                    agentFilter === name
                      ? "bg-[#1a1a1a] text-white"
                      : "bg-[#f5f2ee] text-[#6b6560] hover:bg-[#f0ece7]"
                  )}
                >
                  @{name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Event list */}
      <div className="card-flat overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Terminal className="w-8 h-8 text-[#e8e4de] mx-auto mb-3" />
            <p className="text-[13px] text-[#c4c0ba]">
              {filter !== "all" || agentFilter
                ? "No events match your filters."
                : "No events to show. Activity will appear here when your agents are working."}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((e, i) => (
              <div
                key={e.id}
                className={cn(
                  "px-5 py-3 hover:bg-[#faf8f5] transition-colors border-b border-[#f5f2ee] last:border-b-0 anim-up",
                  i === 0 && !paused && "border-l-3 border-l-[#e85d25] bg-[#faf8f5]"
                )}
              >
                <div className="flex items-center gap-3">
                  {/* Icon */}
                  <span className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border",
                    TYPE_BG[e.type] || "bg-[#f5f2ee] border-[#e8e4de]",
                    TYPE_COLOR[e.type] || "text-[#9b9590]"
                  )}>
                    {ICON_MAP[e.icon] || <Terminal className="w-4 h-4" />}
                  </span>

                  {/* Time */}
                  <span className="text-[11px] text-[#c4c0ba] mono w-12 shrink-0">
                    {new Date(e.timestamp).toLocaleTimeString("en-US", {
                      hour12: false, hour: "2-digit", minute: "2-digit",
                    })}
                  </span>

                  {/* Level badge */}
                  {(e.level === "error" || e.level === "warn") && (
                    <span className={cn(
                      "badge text-[9px]",
                      e.level === "error" ? "badge-red" : "badge-yellow"
                    )}>
                      {e.level}
                    </span>
                  )}

                  {/* Agent */}
                  <span className={cn(
                    "text-[12px] font-semibold",
                    TYPE_COLOR[e.type] || "text-[#9b9590]"
                  )}>
                    {e.agent}
                  </span>

                  {/* Type label */}
                  <span className="text-[10px] text-[#c4c0ba] capitalize">
                    {e.type.replace("_", " ")}
                  </span>
                </div>

                <p className="text-[12px] text-[#6b6560] mt-1 ml-10 leading-relaxed">
                  {e.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Count */}
      <div className="text-center mt-4 text-[11px] text-[#c4c0ba]">
        Showing {filtered.length} event{filtered.length !== 1 ? "s" : ""}
        {filter !== "all" && ` (filtered by ${filter.replace("_", " ")})`}
        {agentFilter && ` from @${agentFilter}`}
      </div>
    </div>
  );
}
