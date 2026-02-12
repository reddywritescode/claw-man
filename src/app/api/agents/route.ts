import { NextRequest, NextResponse } from "next/server";
import { cli, cliJson, getAllAgentSessions } from "@/lib/cli";
import { emit } from "@/lib/events";

// Types from openclaw agents list --json
interface RawAgent {
  id: string;
  workspace: string;
  agentDir: string;
  bindings: number;
  isDefault: boolean;
  routes: string[];
}

export async function GET() {
  try {
    // 1. Get agent list
    const agents = await cliJson<RawAgent[]>("agents list");

    // 2. Fetch sessions for ALL agents in parallel (each has its own store)
    const agentIds = agents.map((a) => a.id);
    const allSessions = await getAllAgentSessions(agentIds);

    // 3. Enrich each agent with its own session data
    const enriched = agents.map((a) => {
      const sessResult = allSessions[a.id];
      const sess = sessResult?.sessions || [];
      const totalTokens = sess.reduce((s, x) => s + (x.totalTokens || 0), 0);
      const lastActive = sess.length
        ? Math.max(...sess.map((s) => s.updatedAt))
        : null;
      return {
        ...a,
        sessions: sess.length,
        totalTokens,
        lastActive,
        model: sess[0]?.model ?? null,
        contextTokens: sess[0]?.contextTokens ?? null,
        status:
          lastActive && Date.now() - lastActive < 120_000
            ? "working"
            : "idle",
      };
    });

    return NextResponse.json({ ok: true, agents: enriched });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: String(e), agents: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    switch (body.action) {
      case "add": {
        let cmd = `agents add ${body.name} --non-interactive`;
        if (body.workspace) cmd += ` --workspace "${body.workspace}"`;
        if (body.model) cmd += ` --model ${body.model}`;
        cmd += " --json";
        const raw = await cli(cmd);
        const result = JSON.parse(raw);

        // Emit event
        await emit(
          "agent_added",
          body.name,
          `Agent "${body.name}" added${body.model ? ` with model ${body.model}` : ""}`,
          "user-plus",
          { agentId: body.name, workspace: body.workspace }
        );

        return NextResponse.json({ ok: true, result });
      }
      case "delete": {
        await cli(`agents delete ${body.id} --yes`);

        // Emit event
        await emit(
          "agent_removed",
          body.id,
          `Agent "${body.id}" removed`,
          "user-minus",
          { agentId: body.id }
        );

        return NextResponse.json({ ok: true });
      }
      case "set-identity": {
        let cmd = `agents set-identity --agent ${body.id}`;
        if (body.name) cmd += ` --name "${body.name}"`;
        if (body.emoji) cmd += ` --emoji "${body.emoji}"`;
        await cli(cmd);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json(
          { ok: false, error: "Unknown action" },
          { status: 400 }
        );
    }
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: String(e) },
      { status: 500 }
    );
  }
}
