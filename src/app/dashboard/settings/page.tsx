"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { RefreshCw, CheckCircle, AlertCircle, ExternalLink } from "lucide-react";

export default function SettingsPage() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/health").then(r => r.json()).then(setHealth).catch(() => setHealth(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-[calc(100vh-52px)]"><RefreshCw className="w-5 h-5 text-[#e85d25] animate-spin" /></div>;

  const h = health as Record<string, unknown> | null;
  const ok = h?.ok === true;
  const channels = (h?.channels || {}) as Record<string, Record<string, unknown>>;
  const labels = (h?.channelLabels || {}) as Record<string, string>;
  const agents = (h?.agents || []) as Array<Record<string, unknown>>;

  return (
    <div className="p-6 max-w-[720px] mx-auto anim-fade space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#1a1a1a] tracking-tight">Settings</h1>
        <p className="text-[13px] text-[#9b9590] mt-1">Gateway status and configuration overview.</p>
      </div>

      {/* Gateway */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          {ok ? <CheckCircle className="w-5 h-5 text-[#16a34a]" /> : <AlertCircle className="w-5 h-5 text-[#dc2626]" />}
          <div>
            <h2 className="text-[15px] font-bold text-[#1a1a1a]">Gateway {ok ? "Healthy" : "Unreachable"}</h2>
            <p className="text-[12px] text-[#9b9590]">ws://127.0.0.1:18789</p>
          </div>
        </div>
        {h && (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Heartbeat", value: h.heartbeatSeconds ? `${Number(h.heartbeatSeconds) / 60}m` : "—" },
              { label: "Default Agent", value: String(h.defaultAgentId || "main") },
              { label: "Response Time", value: h.durationMs ? `${h.durationMs}ms` : "—" },
            ].map(s => (
              <div key={s.label} className="bg-[#faf8f5] rounded-lg px-4 py-3">
                <div className="text-[10px] font-semibold text-[#c4c0ba] uppercase tracking-wider">{s.label}</div>
                <div className="text-[14px] font-bold text-[#1a1a1a] mt-1">{s.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Channels */}
      <div className="card p-5">
        <h2 className="text-[14px] font-bold text-[#1a1a1a] mb-3">Channels</h2>
        {Object.keys(channels).length === 0 ? (
          <p className="text-[13px] text-[#c4c0ba]">No channels configured.</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(channels).map(([key, ch]) => (
              <div key={key} className="flex items-center justify-between bg-[#faf8f5] rounded-lg px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className={cn("dot", ch.running ? "dot-green" : ch.configured ? "dot-yellow" : "dot-gray")} />
                  <span className="text-[13px] font-semibold text-[#1a1a1a]">{labels[key] || key}</span>
                </div>
                <span className={cn("badge", ch.running ? "badge-green" : ch.configured ? "badge-yellow" : "badge-neutral")}>
                  {ch.running ? "running" : ch.configured ? "configured" : "off"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Agents */}
      <div className="card p-5">
        <h2 className="text-[14px] font-bold text-[#1a1a1a] mb-3">Agent Health</h2>
        <div className="space-y-2">
          {agents.map((a, i) => {
            const hb = a.heartbeat as Record<string, unknown> | undefined;
            const sess = a.sessions as Record<string, unknown> | undefined;
            return (
              <div key={i} className="bg-[#faf8f5] rounded-lg px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#1a1a1a]">{String(a.agentId)}</span>
                  <span className="text-[11px] text-[#9b9590]">
                    {sess?.count ? `${sess.count} session${Number(sess.count) !== 1 ? "s" : ""}` : "no sessions"}
                  </span>
                </div>
                <div className="text-[11px] text-[#c4c0ba] mt-1">
                  Heartbeat: {hb?.enabled ? `every ${hb.every}` : "disabled"}
                  {a.isDefault && " · default"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Links */}
      <div className="card p-5">
        <h2 className="text-[14px] font-bold text-[#1a1a1a] mb-3">Useful Links</h2>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "OpenClaw Docs", url: "https://docs.openclaw.ai" },
            { label: "Gateway Config", url: "https://docs.openclaw.ai/gateway/configuration" },
            { label: "Multi-Agent Routing", url: "https://docs.openclaw.ai/concepts/multi-agent" },
            { label: "Troubleshooting", url: "https://docs.openclaw.ai/gateway/troubleshooting" },
          ].map(link => (
            <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-between bg-[#faf8f5] hover:bg-[#f0ece7] rounded-lg px-4 py-2.5 transition-colors group">
              <span className="text-[13px] text-[#6b6560]">{link.label}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#c4c0ba] group-hover:text-[#9b9590]" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
