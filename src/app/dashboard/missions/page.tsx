"use client";

import { useEffect, useState, useCallback } from "react";
import { cn, ago } from "@/lib/utils";
import {
  Plus, Play, Trash2, X, RefreshCw, CheckCircle, Zap,
  FileSearch, PenTool, Bug, MessageSquare, Code,
  Clock, User, Tag, AlertTriangle, ChevronRight,
  ArrowRight, Copy, CheckCircle2,
} from "lucide-react";

interface Mission {
  id: string; title: string; description: string;
  status: string; priority: string; assignedTo: string | null;
  createdAt: number; updatedAt: number; completedAt?: number;
  result?: string; error?: string; tags: string[];
}
interface Agent { id: string; }

const COLUMNS = [
  { key: "queued", label: "Queued", color: "#9b9590" },
  { key: "assigned", label: "Assigned", color: "#2563eb" },
  { key: "in_progress", label: "In Progress", color: "#ca8a04" },
  { key: "review", label: "Review", color: "#7c3aed" },
  { key: "done", label: "Done", color: "#16a34a" },
];

const STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  queued: { label: "Queued", color: "#9b9590", bg: "#f5f2ee" },
  assigned: { label: "Assigned", color: "#2563eb", bg: "#eff6ff" },
  in_progress: { label: "In Progress", color: "#ca8a04", bg: "#fefce8" },
  review: { label: "Awaiting Review", color: "#7c3aed", bg: "#faf5ff" },
  done: { label: "Done", color: "#16a34a", bg: "#f0fdf4" },
  failed: { label: "Failed", color: "#dc2626", bg: "#fef2f2" },
};

const PRIO: Record<string, string> = {
  low: "badge-neutral", medium: "badge-blue", high: "badge-yellow", urgent: "badge-red",
};

const PRIO_LABELS: Record<string, { label: string; color: string }> = {
  low: { label: "Low", color: "#9b9590" },
  medium: { label: "Medium", color: "#2563eb" },
  high: { label: "High", color: "#ca8a04" },
  urgent: { label: "Urgent", color: "#dc2626" },
};

/* ── Mission Templates for Empty State ──────────────── */
const TEMPLATES = [
  {
    icon: <FileSearch className="w-5 h-5" />,
    color: "text-[#2563eb] bg-[#eff6ff]",
    title: "Research a topic",
    desc: "Deep-dive into a subject and summarize findings",
    prompt: "Research the latest developments in",
    priority: "medium" as const,
  },
  {
    icon: <PenTool className="w-5 h-5" />,
    color: "text-[#7c3aed] bg-[#faf5ff]",
    title: "Write content",
    desc: "Draft an article, email, or documentation",
    prompt: "Write a well-structured article about",
    priority: "medium" as const,
  },
  {
    icon: <Code className="w-5 h-5" />,
    color: "text-[#e85d25] bg-[#fff3ed]",
    title: "Code review",
    desc: "Review code for bugs, style, and improvements",
    prompt: "Review this code and suggest improvements:",
    priority: "high" as const,
  },
  {
    icon: <Bug className="w-5 h-5" />,
    color: "text-[#dc2626] bg-[#fef2f2]",
    title: "Debug an issue",
    desc: "Investigate and fix a bug or error",
    prompt: "Debug and fix this issue:",
    priority: "urgent" as const,
  },
  {
    icon: <MessageSquare className="w-5 h-5" />,
    color: "text-[#16a34a] bg-[#f0fdf4]",
    title: "Draft a reply",
    desc: "Compose a thoughtful response to a message",
    prompt: "Draft a professional reply to:",
    priority: "low" as const,
  },
  {
    icon: <Zap className="w-5 h-5" />,
    color: "text-[#ca8a04] bg-[#fefce8]",
    title: "Quick task",
    desc: "A short one-off task for the agent",
    prompt: "",
    priority: "medium" as const,
  },
];

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [priority, setPriority] = useState("medium");
  const [assignTo, setAssignTo] = useState("");
  const [creating, setCreating] = useState(false);

  // Detail modal
  const [selected, setSelected] = useState<Mission | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const [m, a] = await Promise.all([
      fetch("/api/missions").then((r) => r.json()),
      fetch("/api/agents").then((r) => r.json()),
    ]);
    setMissions(m.missions || []);
    setAgents(a.agents || []);
    setLoading(false);

    // Keep selected mission in sync
    if (selected) {
      const updated = (m.missions || []).find((x: Mission) => x.id === selected.id);
      if (updated) setSelected(updated);
    }
  }, [selected]);

  useEffect(() => {
    load();
    const i = setInterval(load, 10_000);
    return () => clearInterval(i);
  }, [load]);

  const openNewWithTemplate = (template: typeof TEMPLATES[number]) => {
    setTitle(template.prompt);
    setDesc("");
    setPriority(template.priority);
    setShowNew(true);
  };

  const create = async () => {
    if (!title.trim()) return;
    setCreating(true);
    await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create", title, description: desc,
        priority, assignedTo: assignTo || null,
      }),
    });
    setShowNew(false); setTitle(""); setDesc(""); setCreating(false);
    load();
  };

  const execute = async (id: string) => {
    await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "execute", id }),
    });
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update", id, updates: { status } }),
    });
    load();
  };

  const del = async (id: string) => {
    await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    if (selected?.id === id) setSelected(null);
    load();
  };

  const copyResult = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-[calc(100vh-52px)]">
        <RefreshCw className="w-5 h-5 text-[#e85d25] animate-spin" />
      </div>
    );

  const hasMissions = missions.length > 0;

  return (
    <div className="p-6 anim-fade">
      <div className="flex items-center justify-between mb-6 max-w-[1440px] mx-auto">
        <div>
          <h1 className="text-[22px] font-bold text-[#1a1a1a] tracking-tight">Mission Queue</h1>
          <p className="text-[13px] text-[#9b9590] mt-1">
            Create tasks, assign them to agents, and track progress in real-time.
          </p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> New Mission
        </button>
      </div>

      {/* Create Modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-6"
          onClick={() => setShowNew(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl border border-[#e8e4de]"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[16px] font-bold">New Mission</h2>
              <button onClick={() => setShowNew(false)}
                className="text-[#c4c0ba] hover:text-[#6b6560]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Title *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="What should the agent do?" className="input" />
              </div>
              <div>
                <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Description</label>
                <textarea value={desc} onChange={(e) => setDesc(e.target.value)}
                  placeholder="Detailed instructions…" rows={3}
                  className="input" style={{ resize: "none" }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Assign to</label>
                  <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className="input">
                    <option value="">Unassigned</option>
                    {agents.map((a) => <option key={a.id} value={a.id}>{a.id}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowNew(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={create} disabled={creating || !title.trim()}
                className="btn btn-primary disabled:opacity-40">
                {creating ? "Creating…" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mission Detail Modal ────────────────────── */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-[#e8e4de] max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 pb-4 border-b border-[#f0ece7]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        color: STATUS_LABELS[selected.status]?.color || "#9b9590",
                        background: STATUS_LABELS[selected.status]?.bg || "#f5f2ee",
                      }}
                    >
                      {STATUS_LABELS[selected.status]?.label || selected.status}
                    </span>
                    <span className={cn("badge text-[10px]", PRIO[selected.priority] || "badge-neutral")}>
                      {selected.priority}
                    </span>
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1a1a1a] leading-tight">
                    {selected.title}
                  </h2>
                </div>
                <button onClick={() => setSelected(null)}
                  className="text-[#c4c0ba] hover:text-[#6b6560] p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-[12px] text-[#9b9590]">
                {selected.assignedTo && (
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span className="font-semibold text-[#6b6560]">@{selected.assignedTo}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Created {new Date(selected.createdAt).toLocaleString()}
                </span>
                {selected.completedAt && (
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#16a34a]" />
                    Completed {new Date(selected.completedAt).toLocaleString()}
                  </span>
                )}
                {selected.tags?.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    {selected.tags.join(", ")}
                  </span>
                )}
              </div>
            </div>

            {/* Body — scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Description */}
              {selected.description && (
                <div>
                  <h3 className="text-[12px] font-bold text-[#6b6560] uppercase tracking-wider mb-2">
                    Description
                  </h3>
                  <p className="text-[13px] text-[#1a1a1a] leading-relaxed whitespace-pre-wrap">
                    {selected.description}
                  </p>
                </div>
              )}

              {/* Result */}
              {selected.result && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[12px] font-bold text-[#16a34a] uppercase tracking-wider">
                      Result
                    </h3>
                    <button
                      onClick={() => copyResult(selected.result || "")}
                      className="flex items-center gap-1.5 text-[11px] text-[#9b9590] hover:text-[#6b6560] transition-colors"
                    >
                      {copied ? (
                        <><CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a]" /> Copied</>
                      ) : (
                        <><Copy className="w-3.5 h-3.5" /> Copy</>
                      )}
                    </button>
                  </div>
                  <div className="bg-[#fafaf9] border border-[#f0ece7] rounded-xl p-4 text-[13px] text-[#1a1a1a] leading-relaxed whitespace-pre-wrap mono max-h-[400px] overflow-y-auto">
                    {selected.result}
                  </div>
                </div>
              )}

              {/* Error */}
              {selected.error && (
                <div>
                  <h3 className="text-[12px] font-bold text-[#dc2626] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Error
                  </h3>
                  <div className="bg-[#fef2f2] border border-[#fecaca] rounded-xl p-4 text-[13px] text-[#dc2626] leading-relaxed whitespace-pre-wrap mono">
                    {selected.error}
                  </div>
                </div>
              )}

              {/* Timeline */}
              <div>
                <h3 className="text-[12px] font-bold text-[#6b6560] uppercase tracking-wider mb-3">
                  Timeline
                </h3>
                <div className="space-y-2">
                  <TimelineItem label="Created" time={selected.createdAt} color="#9b9590" />
                  {selected.status !== "queued" && (
                    <TimelineItem label="Updated" time={selected.updatedAt} color="#2563eb" />
                  )}
                  {selected.completedAt && (
                    <TimelineItem label="Completed" time={selected.completedAt} color="#16a34a" />
                  )}
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="p-4 border-t border-[#f0ece7] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[12px] text-[#c4c0ba]">
                ID: <span className="mono text-[11px]">{selected.id}</span>
              </div>
              <div className="flex items-center gap-2">
                {(selected.status === "queued" || selected.status === "assigned") && (
                  <button onClick={() => { execute(selected.id); }}
                    className="btn btn-primary text-[12px] py-2 px-4">
                    <Play className="w-3.5 h-3.5" /> Run Now
                  </button>
                )}
                {selected.status === "review" && (
                  <button onClick={() => { updateStatus(selected.id, "done"); }}
                    className="btn text-[12px] py-2 px-4 bg-[#16a34a] text-white hover:bg-[#15803d]">
                    <CheckCircle className="w-3.5 h-3.5" /> Mark Done
                  </button>
                )}
                {selected.status === "in_progress" && (
                  <span className="flex items-center gap-2 text-[12px] text-[#ca8a04] font-semibold">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Agent working…
                  </span>
                )}
                {selected.status !== "done" && (
                  <button onClick={() => { del(selected.id); }}
                    className="btn btn-ghost text-[12px] py-2 px-3 text-[#dc2626] hover:bg-[#fef2f2]">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty state with templates */}
      {!hasMissions && (
        <div className="max-w-[1440px] mx-auto">
          <div className="card text-center py-12 px-6 mb-8">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-[18px] font-bold mb-2 text-[#1a1a1a]">No missions yet</h3>
            <p className="text-[13px] text-[#9b9590] mb-6 max-w-md mx-auto">
              Missions are tasks you assign to your OpenClaw agents. Create one from scratch
              or use a template below to get started quickly.
            </p>
            <button onClick={() => setShowNew(true)} className="btn btn-primary mx-auto">
              <Plus className="w-4 h-4" /> Create from Scratch
            </button>
          </div>

          <h3 className="text-[14px] font-bold text-[#1a1a1a] mb-3">Quick Templates</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.title}
                onClick={() => openNewWithTemplate(t)}
                className="card p-4 text-left hover:border-[#d4cfc8] transition-all group"
              >
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", t.color)}>
                  {t.icon}
                </div>
                <h4 className="text-[13px] font-semibold text-[#1a1a1a] mb-1 group-hover:text-[#e85d25] transition-colors">
                  {t.title}
                </h4>
                <p className="text-[11px] text-[#9b9590] leading-relaxed">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Kanban Board */}
      {hasMissions && (
        <div className="flex gap-4 overflow-x-auto pb-6 max-w-[1440px] mx-auto">
          {COLUMNS.map((col) => {
            const items = missions
              .filter((m) => m.status === col.key)
              .sort((a, b) => b.updatedAt - a.updatedAt);
            return (
              <div key={col.key} className="min-w-[260px] flex-1 shrink-0">
                <div className="kanban-header flex items-center justify-between"
                  style={{ borderBottomColor: col.color }}>
                  <span>{col.label}</span>
                  <span className="text-[11px] font-bold bg-[#f5f2ee] text-[#9b9590] w-5 h-5 rounded-full flex items-center justify-center">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5 mt-3 min-h-[180px]">
                  {items.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelected(m)}
                      className="card p-4 anim-up cursor-pointer hover:border-[#d4cfc8] hover:shadow-sm transition-all group"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-[13px] font-semibold text-[#1a1a1a] leading-snug group-hover:text-[#e85d25] transition-colors">
                          {m.title}
                        </h3>
                        <span className={cn("badge text-[10px] shrink-0", PRIO[m.priority] || "badge-neutral")}>
                          {m.priority}
                        </span>
                      </div>
                      {m.description && (
                        <p className="text-[11px] text-[#9b9590] leading-relaxed line-clamp-2 mb-2">
                          {m.description}
                        </p>
                      )}
                      {m.assignedTo && (
                        <div className="text-[11px] text-[#6b6560] font-medium mb-2">
                          @{m.assignedTo}
                        </div>
                      )}
                      {/* Result preview for done/review */}
                      {m.result && (
                        <div className="text-[11px] text-[#16a34a] bg-[#f0fdf4] rounded-md p-2 mb-2 line-clamp-2 mono">
                          {m.result.slice(0, 120)}…
                        </div>
                      )}
                      {m.error && (
                        <div className="text-[11px] text-[#dc2626] bg-[#fef2f2] rounded-md p-2 mb-2 line-clamp-2 mono">
                          {m.error.slice(0, 120)}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-[#f0ece7]">
                        <span className="text-[10px] text-[#c4c0ba]">
                          {ago(Date.now() - m.updatedAt)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(m.status === "queued" || m.status === "assigned") && (
                            <button onClick={(e) => { e.stopPropagation(); execute(m.id); }}
                              className="text-[#16a34a] hover:bg-[#f0fdf4] rounded p-1" title="Run">
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {m.status === "review" && (
                            <button onClick={(e) => { e.stopPropagation(); updateStatus(m.id, "done"); }}
                              className="text-[#16a34a] hover:bg-[#f0fdf4] rounded p-1" title="Mark done">
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <span className="text-[#c4c0ba] group-hover:text-[#9b9590]">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="text-center text-[#c4c0ba] text-[12px] py-10">
                      No items
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Subcomponents ──────────────────────────────────── */

function TimelineItem({ label, time, color }: { label: string; time: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-[12px] font-semibold text-[#6b6560] w-20">{label}</span>
      <span className="text-[12px] text-[#9b9590]">
        {new Date(time).toLocaleString()} ({ago(Date.now() - time)})
      </span>
    </div>
  );
}
