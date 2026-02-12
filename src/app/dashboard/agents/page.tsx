"use client";

import { useEffect, useState, useCallback } from "react";
import { cn, ago, tokens } from "@/lib/utils";
import {
  Plus, Trash2, RefreshCw, X, Send, Cpu, Clock, Hash, Layers,
} from "lucide-react";

interface Agent {
  id: string; workspace: string; isDefault: boolean; sessions: number;
  totalTokens: number; lastActive: number | null; model: string | null;
  status: string; bindings: number; routes: string[];
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newWorkspace, setNewWorkspace] = useState("");
  const [newModel, setNewModel] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quick task dispatch
  const [taskAgent, setTaskAgent] = useState<string | null>(null);
  const [taskText, setTaskText] = useState("");
  const [sendingTask, setSendingTask] = useState(false);
  const [taskSent, setTaskSent] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/agents");
      const data = await res.json();
      setAgents(data.agents || []);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addAgent = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add", name: newName.trim(),
          workspace: newWorkspace || undefined, model: newModel || undefined,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setShowAdd(false); setNewName(""); setNewWorkspace(""); setNewModel("");
      load();
    } catch (e) {
      setError(String(e));
    } finally {
      setAdding(false);
    }
  };

  const deleteAgent = async (id: string) => {
    if (!confirm(`Delete agent "${id}"? This removes its workspace and sessions.`)) return;
    await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    load();
  };

  const sendTask = async (agentId: string) => {
    if (!taskText.trim()) return;
    setSendingTask(true);
    try {
      await fetch("/api/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title: taskText.trim(),
          description: "",
          priority: "medium",
          assignedTo: agentId,
        }),
      });
      // Execute immediately
      const res = await fetch("/api/missions").then((r) => r.json());
      const latest = (res.missions || [])
        .filter((m: { assignedTo: string | null }) => m.assignedTo === agentId)
        .sort((a: { updatedAt: number }, b: { updatedAt: number }) => b.updatedAt - a.updatedAt)[0];
      if (latest) {
        await fetch("/api/missions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "execute", id: latest.id }),
        });
      }
      setTaskSent(agentId);
      setTaskText("");
      setTaskAgent(null);
      setTimeout(() => setTaskSent(null), 2500);
    } catch {
      /* silent */
    } finally {
      setSendingTask(false);
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-[calc(100vh-52px)]">
        <RefreshCw className="w-5 h-5 text-[#e85d25] animate-spin" />
      </div>
    );

  // Calculate max tokens for progress bar scaling
  const maxTokens = Math.max(...agents.map((a) => a.totalTokens), 1);

  return (
    <div className="p-6 max-w-[1000px] mx-auto anim-fade">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-[#1a1a1a] tracking-tight">Agents</h1>
          <p className="text-[13px] text-[#9b9590] mt-1">
            Each agent is an isolated brain with its own workspace, sessions, and identity.
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> Add Agent
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px]">
          {error}
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div
          className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-6"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl border border-[#e8e4de]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[16px] font-bold">New Agent</h2>
              <button onClick={() => setShowAdd(false)} className="text-[#c4c0ba] hover:text-[#6b6560]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Agent ID *</label>
                <input value={newName} onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. work, research, ops" className="input" />
              </div>
              <div>
                <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Workspace (optional)</label>
                <input value={newWorkspace} onChange={(e) => setNewWorkspace(e.target.value)}
                  placeholder="~/.openclaw/workspace-work" className="input" />
              </div>
              <div>
                <label className="text-[12px] font-semibold text-[#6b6560] block mb-1.5">Model (optional)</label>
                <input value={newModel} onChange={(e) => setNewModel(e.target.value)}
                  placeholder="anthropic/claude-sonnet-4-5" className="input" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAdd(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={addAgent} disabled={adding || !newName.trim()}
                className="btn btn-primary disabled:opacity-40">
                {adding ? "Creating…" : "Create Agent"}
              </button>
            </div>
          </div>
        </div>
      )}

      {agents.length === 0 ? (
        <div className="card text-center py-16 px-6">
          <div className="text-5xl mb-4">🦞</div>
          <h3 className="text-[16px] font-bold mb-2">No agents yet</h3>
          <p className="text-[13px] text-[#9b9590] mb-5 max-w-sm mx-auto">
            Add your first agent to get started. Each agent gets its own isolated workspace, sessions, and model.
          </p>
          <button onClick={() => setShowAdd(true)} className="btn btn-primary mx-auto">
            <Plus className="w-4 h-4" /> Add Agent
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {agents.map((a) => {
            const tokenPct = maxTokens > 0 ? Math.min((a.totalTokens / maxTokens) * 100, 100) : 0;

            return (
              <div key={a.id} className="card overflow-hidden anim-up">
                {/* Header row */}
                <div className="p-5 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      {/* Avatar with status */}
                      <div className="relative">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#f0ece7] to-[#e8e4de] flex items-center justify-center text-[16px] font-bold text-[#6b6560] uppercase">
                          {a.id.slice(0, 2)}
                        </div>
                        <span className={cn(
                          "absolute -bottom-0.5 -right-0.5 dot w-[10px] h-[10px] border-2 border-white",
                          a.status === "working" ? "dot-green-pulse" : "dot-gray"
                        )} />
                      </div>

                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[16px] font-bold text-[#1a1a1a]">{a.id}</span>
                          {a.isDefault && (
                            <span className="text-[10px] font-bold text-[#e85d25] bg-[#fff3ed] px-2 py-0.5 rounded-full uppercase tracking-wide">
                              LEAD
                            </span>
                          )}
                          <span className={cn(
                            "badge text-[10px]",
                            a.status === "working" ? "badge-green" : "badge-neutral"
                          )}>
                            <span className={cn(
                              "dot w-[5px] h-[5px]",
                              a.status === "working" ? "dot-green-pulse" : "dot-gray"
                            )} />
                            {a.status === "working" ? "Active" : "Idle"}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#9b9590] mt-1 flex items-center gap-1.5">
                          <Cpu className="w-3 h-3" />
                          {a.model || "No model configured"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Send Task button */}
                      <button
                        onClick={() => setTaskAgent(taskAgent === a.id ? null : a.id)}
                        className={cn(
                          "btn text-[12px] py-1.5 px-3",
                          taskSent === a.id
                            ? "bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0]"
                            : taskAgent === a.id
                              ? "btn-primary"
                              : "btn-secondary"
                        )}
                      >
                        <Send className="w-3.5 h-3.5" />
                        {taskSent === a.id ? "Sent!" : "Send Task"}
                      </button>

                      {!a.isDefault && (
                        <button
                          onClick={() => deleteAgent(a.id)}
                          className="btn btn-ghost text-[#c4c0ba] hover:text-[#dc2626] p-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick task input */}
                  {taskAgent === a.id && (
                    <div className="mt-4 flex gap-2 anim-up">
                      <input
                        value={taskText}
                        onChange={(e) => setTaskText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendTask(a.id)}
                        placeholder={`What should ${a.id} do?`}
                        className="input flex-1 text-[13px]"
                        autoFocus
                      />
                      <button
                        onClick={() => sendTask(a.id)}
                        disabled={sendingTask || !taskText.trim()}
                        className="btn btn-primary text-[12px] py-2 disabled:opacity-40"
                      >
                        {sendingTask ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Go"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-4 border-t border-[#f0ece7]">
                  <StatCell icon={<Layers className="w-3.5 h-3.5" />} label="Sessions" value={String(a.sessions)} />
                  <StatCell icon={<Hash className="w-3.5 h-3.5" />} label="Bindings" value={String(a.bindings)} />
                  <StatCell icon={<Clock className="w-3.5 h-3.5" />} label="Last Active" value={a.lastActive ? ago(Date.now() - a.lastActive) : "—"} />
                  <div className="px-4 py-3 border-l border-[#f0ece7]">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Cpu className="w-3 h-3 text-[#c4c0ba]" />
                      <span className="text-[10px] text-[#c4c0ba] font-semibold uppercase tracking-wider">Tokens</span>
                    </div>
                    <div className="text-[14px] font-bold text-[#1a1a1a]">{tokens(a.totalTokens)}</div>
                    {/* Progress bar */}
                    <div className="mt-1.5 h-1.5 bg-[#f0ece7] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${tokenPct}%`,
                          background: tokenPct > 80 ? "#dc2626" : tokenPct > 50 ? "#ca8a04" : "#16a34a",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Workspace path */}
                <div className="px-5 py-2 bg-[#faf8f5] border-t border-[#f0ece7] text-[11px] text-[#c4c0ba] mono truncate">
                  {a.workspace.replace(/\/Users\/\w+/, "~")}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="px-4 py-3 border-l border-[#f0ece7] first:border-l-0">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[#c4c0ba]">{icon}</span>
        <span className="text-[10px] text-[#c4c0ba] font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-[14px] font-bold text-[#1a1a1a]">{value}</div>
    </div>
  );
}
