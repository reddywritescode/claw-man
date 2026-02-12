import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", background: "#faf8f5", display: "flex", flexDirection: "column" }}>
      {/* Nav */}
      <nav style={{
        height: 56, borderBottom: "1px solid #e8e4de", background: "white",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 32px", maxWidth: 1200, width: "100%", margin: "0 auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8, background: "#e85d25",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "white", fontWeight: 800, fontSize: 15,
          }}>C</div>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: "-0.02em", color: "#1a1a1a" }}>claw-man</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <a href="https://docs.openclaw.ai" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 13, color: "#9b9590", textDecoration: "none" }}>Docs</a>
          <a href="https://github.com/openclaw/openclaw" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 13, color: "#9b9590", textDecoration: "none" }}>GitHub</a>
          <Link href="/dashboard" style={{
            background: "#e85d25", color: "white", fontSize: 13, fontWeight: 600,
            padding: "7px 18px", borderRadius: 8, textDecoration: "none",
          }}>Open Dashboard</Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{
        padding: "72px 32px 40px", textAlign: "center", maxWidth: 680,
        margin: "0 auto", width: "100%",
      }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: "4px 14px", borderRadius: 20, background: "#fff3ed",
          border: "1px solid #fed7aa", fontSize: 12, fontWeight: 600, color: "#e85d25",
          marginBottom: 24,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#16a34a" }} />
          Built on OpenClaw
        </div>

        <h1 style={{
          fontSize: 48, fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em",
          color: "#1a1a1a", marginBottom: 16,
        }}>
          Mission Control for<br />your AI Agents
        </h1>

        <p style={{
          fontSize: 17, lineHeight: 1.6, color: "#6b6560", maxWidth: 520,
          margin: "0 auto 32px",
        }}>
          Manage, monitor, and dispatch tasks to your OpenClaw agents from one dashboard.
          Deploy locally, your data stays yours.
        </p>

        <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
          <Link href="/dashboard" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "#e85d25", color: "white", fontWeight: 600, fontSize: 14,
            padding: "10px 24px", borderRadius: 10, textDecoration: "none",
          }}>
            Open Dashboard <ArrowRight size={16} />
          </Link>
          <a href="https://docs.openclaw.ai/start/getting-started" target="_blank" rel="noopener noreferrer"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "white", color: "#1a1a1a", fontWeight: 600, fontSize: 14,
              padding: "10px 24px", borderRadius: 10, textDecoration: "none",
              border: "1px solid #e8e4de",
            }}>
            Getting Started
          </a>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section style={{
        padding: "20px 32px 60px", maxWidth: 1040, width: "100%", margin: "0 auto",
      }}>
        <div style={{
          background: "white", border: "1px solid #e8e4de", borderRadius: 16,
          overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,.06), 0 1px 4px rgba(0,0,0,.04)",
        }}>
          {/* Fake top bar */}
          <div style={{
            height: 44, borderBottom: "1px solid #f0ece7", display: "flex",
            alignItems: "center", padding: "0 16px", gap: 8, background: "#faf8f5",
          }}>
            <div style={{ display: "flex", gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#fecaca" }} />
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#fef08a" }} />
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#bbf7d0" }} />
            </div>
            <div style={{
              flex: 1, textAlign: "center", fontSize: 11, color: "#c4c0ba",
              fontFamily: "monospace",
            }}>
              localhost:3000/dashboard
            </div>
          </div>

          {/* Fake dashboard content */}
          <div style={{ padding: 20 }}>
            {/* Status strip */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                borderRadius: 8, background: "#f0fdf4", border: "1px solid #bbf7d0",
                fontSize: 11, fontWeight: 600, color: "#16a34a",
              }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#16a34a" }} />
                Gateway Online
              </div>
              <div style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                borderRadius: 8, background: "#f5f2ee", fontSize: 11, fontWeight: 500, color: "#6b6560",
              }}>
                3 agents · 1 active
              </div>
              <div style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                borderRadius: 8, background: "#f5f2ee", fontSize: 11, fontWeight: 500, color: "#6b6560",
              }}>
                5 missions · 2 running
              </div>
              <div style={{
                display: "flex", alignItems: "center", gap: 4, padding: "4px 10px",
                borderRadius: 20, background: "#f0fdf4", border: "1px solid #bbf7d0",
                fontSize: 10, fontWeight: 600, color: "#16a34a",
              }}>
                Telegram
              </div>
            </div>

            {/* Dispatch bar */}
            <div style={{
              border: "1px solid #e8e4de", borderRadius: 10, padding: 12,
              marginBottom: 16, display: "flex", gap: 8, alignItems: "center",
            }}>
              <div style={{
                flex: 1, height: 36, background: "#f5f2ee", borderRadius: 8,
                display: "flex", alignItems: "center", padding: "0 12px",
                fontSize: 12, color: "#c4c0ba",
              }}>
                What should your agent do?
              </div>
              <div style={{
                height: 36, padding: "0 12px", background: "#faf8f5", borderRadius: 8,
                border: "1px solid #e8e4de", display: "flex", alignItems: "center",
                fontSize: 11, color: "#6b6560", fontWeight: 600,
              }}>
                main
              </div>
              <div style={{
                height: 36, padding: "0 16px", background: "#e85d25", borderRadius: 8,
                display: "flex", alignItems: "center", fontSize: 12,
                color: "white", fontWeight: 600,
              }}>
                Dispatch
              </div>
            </div>

            {/* Three columns */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              {/* Agents col */}
              <div style={{ border: "1px solid #f0ece7", borderRadius: 10, overflow: "hidden" }}>
                <div style={{
                  padding: "10px 12px", borderBottom: "1px solid #f0ece7",
                  fontSize: 11, fontWeight: 700, color: "#1a1a1a",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  <span style={{ color: "#c4c0ba" }}>&#x1F464;</span> Agents
                  <span style={{
                    marginLeft: "auto", fontSize: 10, color: "#c4c0ba",
                    background: "#f5f2ee", padding: "1px 6px", borderRadius: 10,
                  }}>3</span>
                </div>
                {["main", "research", "ops"].map((name, i) => (
                  <div key={name} style={{
                    padding: "8px 12px", display: "flex", alignItems: "center", gap: 8,
                    borderBottom: i < 2 ? "1px solid #f5f2ee" : "none",
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%",
                      background: "linear-gradient(135deg, #f0ece7, #e8e4de)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, fontWeight: 700, color: "#6b6560",
                      textTransform: "uppercase",
                    }}>{name.slice(0, 2)}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#1a1a1a" }}>{name}</div>
                      <div style={{ fontSize: 10, color: "#c4c0ba" }}>claude-sonnet · 24k tok</div>
                    </div>
                    <span style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: i === 0 ? "#16a34a" : "#e8e4de",
                    }} />
                  </div>
                ))}
              </div>

              {/* Missions col */}
              <div style={{ border: "1px solid #f0ece7", borderRadius: 10, overflow: "hidden" }}>
                <div style={{
                  padding: "10px 12px", borderBottom: "1px solid #f0ece7",
                  fontSize: 11, fontWeight: 700, color: "#1a1a1a",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  <span style={{ color: "#c4c0ba" }}>&#x1F4CB;</span> Recent Missions
                  <span style={{
                    marginLeft: "auto", fontSize: 10, color: "#c4c0ba",
                    background: "#f5f2ee", padding: "1px 6px", borderRadius: 10,
                  }}>5</span>
                </div>
                {[
                  { t: "Research AI agents", s: "in progress", sc: "#ca8a04", sb: "#fefce8" },
                  { t: "Draft blog post", s: "review", sc: "#7c3aed", sb: "#faf5ff" },
                  { t: "Fix auth bug", s: "done", sc: "#16a34a", sb: "#f0fdf4" },
                ].map((m, i) => (
                  <div key={m.t} style={{
                    padding: "8px 12px", display: "flex", alignItems: "center", justifyContent: "space-between",
                    borderBottom: i < 2 ? "1px solid #f5f2ee" : "none",
                  }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: "#1a1a1a" }}>{m.t}</span>
                    <span style={{
                      fontSize: 9, fontWeight: 600, padding: "2px 8px", borderRadius: 20,
                      background: m.sb, color: m.sc,
                    }}>{m.s}</span>
                  </div>
                ))}
              </div>

              {/* Feed col */}
              <div style={{ border: "1px solid #f0ece7", borderRadius: 10, overflow: "hidden" }}>
                <div style={{
                  padding: "10px 12px", borderBottom: "1px solid #f0ece7",
                  fontSize: 11, fontWeight: 700, color: "#1a1a1a",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  <span style={{ color: "#c4c0ba" }}>&#x26A1;</span> Live Feed
                </div>
                {[
                  { t: "14:32", a: "main", c: "Finished code review task", col: "#16a34a" },
                  { t: "14:28", a: "research", c: "Called web_search tool", col: "#7c3aed" },
                  { t: "14:25", a: "main", c: "Incoming Telegram message", col: "#2563eb" },
                ].map((e, i) => (
                  <div key={i} style={{
                    padding: "6px 12px", borderBottom: i < 2 ? "1px solid #f5f2ee" : "none",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 10, color: "#c4c0ba", fontFamily: "monospace", width: 32 }}>{e.t}</span>
                      <span style={{ fontSize: 10, fontWeight: 600, color: e.col }}>{e.a}</span>
                    </div>
                    <div style={{ fontSize: 10, color: "#9b9590", marginLeft: 38 }}>{e.c}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{
        padding: "40px 32px 60px", maxWidth: 1000, width: "100%", margin: "0 auto",
      }}>
        <h2 style={{
          fontSize: 24, fontWeight: 800, textAlign: "center", marginBottom: 40,
          color: "#1a1a1a", letterSpacing: "-0.02em",
        }}>
          What&apos;s inside
        </h2>

        <div style={{
          display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16,
        }}>
          {[
            { emoji: "👥", title: "Agent Roster", desc: "See all agents at a glance — workspace, sessions, identity, model, token usage, and live status." },
            { emoji: "📋", title: "Mission Queue", desc: "Create tasks, assign to agents, track progress on a Kanban board. One-click dispatch to any agent." },
            { emoji: "⚡", title: "Live Activity Feed", desc: "Real-time stream from your gateway — agent runs, tool calls, channel events, filtered and clean." },
            { emoji: "📡", title: "Multi-Channel", desc: "Monitor Telegram, WhatsApp, Discord, Slack — one gateway serves all channels simultaneously." },
            { emoji: "🔒", title: "Self-Hosted", desc: "Everything runs on your machine. No cloud. No data leaving your network. Full control." },
            { emoji: "🚀", title: "Zero Config", desc: "Point it at your OpenClaw gateway. It reads your agents, sessions, and channels automatically." },
          ].map((f) => (
            <div key={f.title} style={{
              background: "white", border: "1px solid #e8e4de", borderRadius: 12,
              padding: 24,
            }}>
              <div style={{ fontSize: 24, marginBottom: 12 }}>{f.emoji}</div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1a1a1a", marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: 13, lineHeight: 1.6, color: "#9b9590" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick start */}
      <section style={{
        padding: "40px 32px 80px", maxWidth: 600, width: "100%", margin: "0 auto",
      }}>
        <h2 style={{
          fontSize: 24, fontWeight: 800, textAlign: "center", marginBottom: 32,
          color: "#1a1a1a", letterSpacing: "-0.02em",
        }}>
          Get running in 4 steps
        </h2>

        <div style={{
          background: "white", border: "1px solid #e8e4de", borderRadius: 12,
          padding: 32, display: "flex", flexDirection: "column", gap: 24,
        }}>
          {[
            { n: 1, text: "Install OpenClaw", cmd: "npm install -g openclaw@latest" },
            { n: 2, text: "Start the gateway", cmd: "openclaw gateway" },
            { n: 3, text: "Launch claw-man", cmd: "cd claw-man && npm install && npm run dev" },
            { n: 4, text: "Open the dashboard", cmd: "http://localhost:3000/dashboard" },
          ].map((s) => (
            <div key={s.n} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", background: "#e85d25",
                color: "white", fontSize: 13, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>{s.n}</div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1a1a" }}>{s.text}</div>
                <code style={{
                  fontSize: 13, color: "#e85d25", marginTop: 4, display: "block",
                  fontFamily: "'SF Mono', 'JetBrains Mono', monospace",
                }}>{s.cmd}</code>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: "1px solid #e8e4de", padding: "20px 32px",
        textAlign: "center", fontSize: 12, color: "#c4c0ba",
      }}>
        claw-man is open source &middot; Built on{" "}
        <a href="https://openclaw.ai" target="_blank" rel="noopener noreferrer"
          style={{ color: "#e85d25", textDecoration: "none" }}>OpenClaw</a>
      </footer>
    </div>
  );
}
