"use client";

import { useEffect, useState, useCallback } from "react";
import { cn, ago, tokens } from "@/lib/utils";
import {
  Users, ListChecks, Radio, ArrowRight, RefreshCw,
  Send, ChevronDown, Activity, Zap, Heart,
  CheckCircle2, PlayCircle, AlertCircle, Wrench, Inbox,
  MessageSquare, Terminal, Clock, Plus, Trash2, Eye,
  UserPlus, UserMinus, Bot,
} from "lucide-react";
import Link from "next/link";

/* ── Types ─────────────────────────────────────────── */

interface Agent {
  id: string; isDefault: boolean; sessions: number;
  totalTokens: number; lastActive: number | null;
  model: string | null; status: string; workspace: string;
}
interface Mission {
  id: string; title: string; status: string;
  priority: string; assignedTo: string | null; updatedAt: number;
}
interface FeedItem {
  id: string; timestamp: number; type: string;
  icon: string; agent: string; content: string;
}
interface HealthData {
  ok?: boolean;
  channels?: Record<string, { configured?: boolean; running?: boolean }>;
  channelLabels?: Record<string, string>;
  agents?: Array<{ agentId: string; isDefault?: boolean }>;
}

/* ── Icon map for feed events ──────────────────────── */

const FEED_ICON: Record<string, React.ReactNode> = {
  check: <CheckCircle2 className="w-3.5 h-3.5" />,
  play: <PlayCircle className="w-3.5 h-3.5" />,
  alert: <AlertCircle className="w-3.5 h-3.5" />,
  wrench: <Wrench className="w-3.5 h-3.5" />,
  inbox: <Inbox className="w-3.5 h-3.5" />,
  send: <Send className="w-3.5 h-3.5" />,
  radio: <Radio className="w-3.5 h-3.5" />,
  heart: <Heart className="w-3.5 h-3.5" />,
  clock: <Clock className="w-3.5 h-3.5" />,
  globe: <Zap className="w-3.5 h-3.5" />,
  key: <Zap className="w-3.5 h-3.5" />,
  terminal: <Terminal className="w-3.5 h-3.5" />,
  bot: <Bot className="w-3.5 h-3.5" />,
  "alert-triangle": <AlertCircle className="w-3.5 h-3.5" />,
  plus: <Plus className="w-3.5 h-3.5" />,
  trash: <Trash2 className="w-3.5 h-3.5" />,
  eye: <Eye className="w-3.5 h-3.5" />,
  "arrow-right": <ArrowRight className="w-3.5 h-3.5" />,
  "user-plus": <UserPlus className="w-3.5 h-3.5" />,
  "user-minus": <UserMinus className="w-3.5 h-3.5" />,
};

const FEED_COLOR: Record<string, string> = {
  // Log event types
  agent_running: "text-[#ca8a04]",
  agent_complete: "text-[#16a34a]",
  tool_call: "text-[#7c3aed]",
  llm_call: "text-[#6b6560]",
  message_in: "text-[#2563eb]",
  message_out: "text-[#2563eb]",
  channel: "text-[#2563eb]",
  heartbeat: "text-[#9b9590]",
  session: "text-[#7c3aed]",
  cron: "text-[#6b6560]",
  webhook: "text-[#e85d25]",
  // App event types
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
  error: "text-[#dc2626]",
  system: "text-[#9b9590]",
};

/* ── Main ──────────────────────────────────────────── */

export default function MissionControl() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);

  // Dispatch bar
  const [dispatchText, setDispatchText] = useState("");
  const [dispatchAgent, setDispatchAgent] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchOk, setDispatchOk] = useState(false);
  const [showAgentPicker, setShowAgentPicker] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, m, f, h] = await Promise.all([
        fetch("/api/agents").then((r) => r.json()),
        fetch("/api/missions").then((r) => r.json()),
        fetch("/api/feed").then((r) => r.json()),
        fetch("/api/health").then((r) => r.json()),
      ]);
      setAgents(a.agents || []);
      setMissions(m.missions || []);
      setFeed((f.events || []).slice(0, 15));
      setHealth(h);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const i = setInterval(load, 12_000);
    return () => clearInterval(i);
  }, [load]);

  // Dispatch a quick task
  const dispatch = async () => {
    if (!dispatchText.trim()) return;
    setDispatching(true);
    try {
      const agent = dispatchAgent || agents[0]?.id || "main";
      await fetch("/api/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title: dispatchText.trim(),
          description: "",
          priority: "medium",
          assignedTo: agent,
        }),
      });
      // Also execute immediately
      const res = await fetch("/api/missions").then((r) => r.json());
      const latest = (res.missions || []).sort(
        (a: Mission, b: Mission) => b.updatedAt - a.updatedAt
      )[0];
      if (latest) {
        await fetch("/api/missions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "execute", id: latest.id }),
        });
      }
      setDispatchText("");
      setDispatchOk(true);
      setTimeout(() => setDispatchOk(false), 2000);
      load();
    } catch {
      /* silent */
    } finally {
      setDispatching(false);
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-[calc(100vh-52px)]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-5 h-5 text-[#e85d25] animate-spin" />
          <span className="text-[13px] text-[#9b9590]">Loading Mission Control…</span>
        </div>
      </div>
    );

  const working = agents.filter((a) => a.status === "working").length;
  const running = missions.filter((m) => m.status === "in_progress").length;
  const channels = health?.channels || {};
  const channelLabels = health?.channelLabels || {};
  const activeChannels = Object.entries(channels).filter(([, ch]) => ch.running);
  const configuredChannels = Object.entries(channels).filter(
    ([, ch]) => ch.configured && !ch.running
  );

  return (
    <div className="p-5 max-w-[1400px] mx-auto anim-fade">
      {/* ── Status Strip ────────────────────────────── */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        {/* Gateway */}
        <div
          className={cn(
            "flex items-center gap-2 px-3.5 py-2 rounded-lg border text-[12px] font-semibold",
            health?.ok
              ? "bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]"
              : "bg-[#fef2f2] text-[#dc2626] border-[#fecaca]"
          )}
        >
          <span
            className={cn(
              "dot w-[7px] h-[7px]",
              health?.ok ? "dot-green-pulse" : "dot-red"
            )}
          />
          Gateway {health?.ok ? "Online" : "Offline"}
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-[#e8e4de]" />

        {/* Agents summary */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f5f2ee] text-[12px] font-medium text-[#6b6560]">
          <Users className="w-3.5 h-3.5 text-[#9b9590]" />
          <span className="font-bold text-[#1a1a1a]">{agents.length}</span> agent{agents.length !== 1 ? "s" : ""}
          {working > 0 && (
            <span className="ml-1 flex items-center gap-1">
              <span className="dot w-[6px] h-[6px] dot-green-pulse" />
              <span className="text-[#16a34a] font-semibold">{working} active</span>
            </span>
          )}
        </div>

        {/* Tasks */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f5f2ee] text-[12px] font-medium text-[#6b6560]">
          <ListChecks className="w-3.5 h-3.5 text-[#9b9590]" />
          <span className="font-bold text-[#1a1a1a]">{missions.length}</span> mission{missions.length !== 1 ? "s" : ""}
          {running > 0 && (
            <span className="ml-1 text-[#ca8a04] font-semibold">{running} running</span>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-[#e8e4de]" />

        {/* Channel pills */}
        {activeChannels.map(([key]) => (
          <div
            key={key}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[11px] font-semibold text-[#16a34a]"
          >
            <span className="dot w-[5px] h-[5px] dot-green" />
            {channelLabels[key] || key}
          </div>
        ))}
        {configuredChannels.map(([key]) => (
          <div
            key={key}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#fefce8] border border-[#fef08a] text-[11px] font-semibold text-[#ca8a04]"
          >
            <span className="dot w-[5px] h-[5px] dot-yellow" />
            {channelLabels[key] || key}
          </div>
        ))}
        {Object.keys(channels).length === 0 && (
          <div className="text-[11px] text-[#c4c0ba] italic">No channels</div>
        )}
      </div>

      {/* ── Dispatch Bar ────────────────────────────── */}
      <div className="card p-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              value={dispatchText}
              onChange={(e) => setDispatchText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && dispatch()}
              placeholder="What should your agent do?"
              className="input pr-4 py-2.5 text-[14px]"
              disabled={dispatching}
            />
          </div>

          {/* Agent selector */}
          <div className="relative">
            <button
              onClick={() => setShowAgentPicker(!showAgentPicker)}
              className="btn btn-secondary py-2.5 min-w-[120px] justify-between text-[13px]"
            >
              <span className="truncate">
                {dispatchAgent || agents[0]?.id || "main"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#9b9590] shrink-0" />
            </button>
            {showAgentPicker && (
              <div className="absolute top-full mt-1 right-0 bg-white border border-[#e8e4de] rounded-lg shadow-lg z-20 min-w-[160px] py-1">
                {agents.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setDispatchAgent(a.id);
                      setShowAgentPicker(false);
                    }}
                    className="w-full text-left px-3 py-2 text-[13px] hover:bg-[#f5f2ee] flex items-center gap-2"
                  >
                    <span
                      className={cn(
                        "dot w-[6px] h-[6px]",
                        a.status === "working" ? "dot-green-pulse" : "dot-gray"
                      )}
                    />
                    <span className="font-medium">{a.id}</span>
                    {a.isDefault && (
                      <span className="text-[10px] text-[#e85d25] ml-auto">default</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Send button */}
          <button
            onClick={dispatch}
            disabled={dispatching || !dispatchText.trim()}
            className={cn(
              "btn py-2.5 px-5",
              dispatchOk ? "bg-[#16a34a] text-white" : "btn-primary",
              "disabled:opacity-40"
            )}
          >
            {dispatching ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : dispatchOk ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Sent
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Dispatch
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Three Panels ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Left: Agent Roster ──────────────────── */}
        <div className="card-flat overflow-hidden">
          <SectionHeader
            icon={<Users className="w-4 h-4" />}
            title="Agents"
            count={agents.length}
            href="/dashboard/agents"
          />
          <div className="divide-y divide-[#f0ece7]">
            {agents.length === 0 ? (
              <EmptyState
                text="No agents configured"
                link="/dashboard/agents"
                linkText="View agents"
              />
            ) : (
              agents.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-[#faf8f5] transition-colors"
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f0ece7] to-[#e8e4de] flex items-center justify-center text-[12px] font-bold text-[#6b6560] uppercase">
                      {a.id.slice(0, 2)}
                    </div>
                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 dot w-[8px] h-[8px] border-2 border-white",
                        a.status === "working" ? "dot-green-pulse" : "dot-gray"
                      )}
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[#1a1a1a] truncate">
                        {a.id}
                      </span>
                      {a.isDefault && (
                        <span className="text-[9px] font-bold text-[#e85d25] bg-[#fff3ed] px-1.5 py-0.5 rounded uppercase tracking-wide">
                          LEAD
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9b9590] mt-0.5 truncate">
                      {a.model || "no model"} · {tokens(a.totalTokens)} tok
                    </div>
                  </div>

                  {/* Status */}
                  <div className="text-right shrink-0">
                    <div
                      className={cn(
                        "text-[11px] font-semibold",
                        a.status === "working" ? "text-[#16a34a]" : "text-[#c4c0ba]"
                      )}
                    >
                      {a.status === "working" ? "Active" : "Idle"}
                    </div>
                    <div className="text-[10px] text-[#c4c0ba]">
                      {a.lastActive ? ago(Date.now() - a.lastActive) : "—"}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Center: Recent Missions ─────────────── */}
        <div className="card-flat overflow-hidden">
          <SectionHeader
            icon={<ListChecks className="w-4 h-4" />}
            title="Recent Missions"
            count={missions.length}
            href="/dashboard/missions"
          />
          <div className="divide-y divide-[#f0ece7]">
            {missions.length === 0 ? (
              <EmptyState
                text="No missions yet"
                link="/dashboard/missions"
                linkText="Create a mission"
              />
            ) : (
              missions
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 7)
                .map((m) => (
                  <div
                    key={m.id}
                    className="px-4 py-3 hover:bg-[#faf8f5] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#1a1a1a] truncate">
                        {m.title}
                      </span>
                      <StatusPill status={m.status} />
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-[#c4c0ba]">
                      {m.assignedTo && (
                        <span className="text-[#9b9590] font-medium">
                          @{m.assignedTo}
                        </span>
                      )}
                      <span>{ago(Date.now() - m.updatedAt)}</span>
                      <span
                        className={cn(
                          "capitalize",
                          m.priority === "urgent"
                            ? "text-[#dc2626]"
                            : m.priority === "high"
                              ? "text-[#ca8a04]"
                              : ""
                        )}
                      >
                        {m.priority}
                      </span>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* ── Right: Live Feed ────────────────────── */}
        <div className="card-flat overflow-hidden">
          <SectionHeader
            icon={<Activity className="w-4 h-4" />}
            title="Live Feed"
            href="/dashboard/feed"
          />
          {feed.length === 0 ? (
            <div className="py-10 text-center px-4">
              <Activity className="w-6 h-6 text-[#e8e4de] mx-auto mb-2" />
              <p className="text-[13px] text-[#c4c0ba]">No activity yet</p>
              <p className="text-[11px] text-[#e8e4de] mt-1">Dispatch a task above to see real-time activity here</p>
            </div>
          ) : (
            <div className="max-h-[480px] overflow-y-auto">
              {feed.map((e, i) => (
                <div
                  key={e.id}
                  className={cn(
                    "px-4 py-2.5 hover:bg-[#faf8f5] transition-colors border-b border-[#f5f2ee] last:border-0",
                    i === 0 && "bg-[#faf8f5]"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "shrink-0",
                        FEED_COLOR[e.type] || "text-[#9b9590]"
                      )}
                    >
                      {FEED_ICON[e.icon] || (
                        <Terminal className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span className="text-[11px] text-[#c4c0ba] mono w-10 shrink-0">
                      {new Date(e.timestamp).toLocaleTimeString("en-US", {
                        hour12: false,
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        FEED_COLOR[e.type] || "text-[#9b9590]"
                      )}
                    >
                      {e.agent}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9b9590] mt-0.5 ml-[68px] truncate leading-relaxed">
                    {e.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Subcomponents ──────────────────────────────────── */

function SectionHeader({
  icon,
  title,
  count,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  count?: number;
  href: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-[#f0ece7]">
      <div className="flex items-center gap-2">
        <span className="text-[#c4c0ba]">{icon}</span>
        <h2 className="text-[13px] font-bold text-[#1a1a1a]">{title}</h2>
        {count !== undefined && (
          <span className="text-[11px] font-semibold text-[#c4c0ba] bg-[#f5f2ee] px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </div>
      <Link
        href={href}
        className="text-[11px] font-semibold text-[#e85d25] hover:text-[#d14d18] flex items-center gap-1 transition-colors"
      >
        View all <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}

function EmptyState({
  text,
  link,
  linkText,
}: {
  text: string;
  link?: string;
  linkText?: string;
}) {
  return (
    <div className="py-10 text-center">
      <p className="text-[13px] text-[#c4c0ba]">{text}</p>
      {link && linkText && (
        <Link
          href={link}
          className="text-[12px] font-semibold text-[#e85d25] hover:text-[#d14d18] mt-2 inline-block"
        >
          {linkText}
        </Link>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    queued: "badge-neutral",
    assigned: "badge-blue",
    in_progress: "badge-yellow",
    review: "badge-purple",
    done: "badge-green",
    failed: "badge-red",
  };
  return (
    <span className={cn("badge text-[10px]", map[status] || "badge-neutral")}>
      {status.replace("_", " ")}
    </span>
  );
}
