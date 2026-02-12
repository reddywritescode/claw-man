import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { cli, notifyTelegram } from "@/lib/cli";
import { emit } from "@/lib/events";

const DIR = join(process.env.HOME || "/tmp", ".claw-man");
const FILE = join(DIR, "missions.json");

interface Mission {
  id: string;
  title: string;
  description: string;
  status: "queued" | "assigned" | "in_progress" | "review" | "done" | "failed";
  priority: "low" | "medium" | "high" | "urgent";
  assignedTo: string | null;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  tags: string[];
  result?: string;
  error?: string;
}

async function load(): Promise<Mission[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf-8"));
  } catch {
    return [];
  }
}

async function save(m: Mission[]) {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(m, null, 2));
}

export async function GET() {
  return NextResponse.json({ ok: true, missions: await load() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const missions = await load();

    switch (body.action) {
      case "create": {
        const m: Mission = {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: body.title,
          description: body.description || "",
          status: body.assignedTo ? "assigned" : "queued",
          priority: body.priority || "medium",
          assignedTo: body.assignedTo || null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          tags: body.tags || [],
        };
        missions.push(m);
        await save(missions);

        // Emit event
        await emit(
          "mission_created",
          m.assignedTo || "system",
          `Mission created: "${m.title}"${m.assignedTo ? ` → assigned to ${m.assignedTo}` : ""}`,
          "plus",
          { missionId: m.id, priority: m.priority }
        );

        return NextResponse.json({ ok: true, mission: m });
      }

      case "update": {
        const i = missions.findIndex((x) => x.id === body.id);
        if (i < 0)
          return NextResponse.json(
            { ok: false, error: "Not found" },
            { status: 404 }
          );

        const oldStatus = missions[i].status;
        Object.assign(missions[i], body.updates, { updatedAt: Date.now() });
        if (body.updates?.status === "done")
          missions[i].completedAt = Date.now();
        await save(missions);

        // Emit event if status changed
        const newStatus = missions[i].status;
        if (oldStatus !== newStatus) {
          const agent = missions[i].assignedTo || "system";
          await emit(
            "mission_status_changed",
            agent,
            `"${missions[i].title}" moved to ${newStatus.replace("_", " ")}`,
            newStatus === "done"
              ? "check"
              : newStatus === "review"
                ? "eye"
                : "arrow-right",
            {
              missionId: missions[i].id,
              from: oldStatus,
              to: newStatus,
            }
          );

          // Telegram notification when mission is marked done
          if (newStatus === "done") {
            const m = missions[i];
            const resultPreview = m.result
              ? m.result.slice(0, 300)
              : "No result recorded";
            notifyTelegram(
              `✅ Mission Done\n\nAgent: ${agent}\nTask: ${m.title}\n\n${resultPreview}`
            );
          }
        }

        return NextResponse.json({ ok: true, mission: missions[i] });
      }

      case "delete": {
        const m = missions.find((x) => x.id === body.id);
        if (m) {
          await emit(
            "mission_deleted",
            m.assignedTo || "system",
            `Mission deleted: "${m.title}"`,
            "trash",
            { missionId: m.id }
          );
        }
        await save(missions.filter((x) => x.id !== body.id));
        return NextResponse.json({ ok: true });
      }

      case "execute": {
        const m = missions.find((x) => x.id === body.id);
        if (!m)
          return NextResponse.json(
            { ok: false, error: "Not found" },
            { status: 404 }
          );

        const idx = missions.indexOf(m);
        missions[idx].status = "in_progress";
        missions[idx].updatedAt = Date.now();
        await save(missions);

        const agentId = m.assignedTo || "main";

        // Emit dispatch event
        await emit(
          "mission_dispatched",
          agentId,
          `Dispatched "${m.title}" to ${agentId}`,
          "send",
          { missionId: m.id }
        );

        // Fire agent task in background
        const msg = `Task: ${m.title}\\n\\nDetails: ${m.description}`.replace(
          /"/g,
          '\\"'
        );
        cli(`agent --agent ${agentId} --message "${msg}" --thinking minimal --json`, 120_000)
          .then(async (result) => {
            const ms = await load();
            const mi = ms.findIndex((x) => x.id === body.id);
            if (mi >= 0) {
              // Extract the agent's text response
              let resultText = result;
              try {
                const parsed = JSON.parse(result);
                const payloads = parsed?.result?.payloads;
                if (payloads?.[0]?.text) resultText = payloads[0].text;
              } catch { /* use raw */ }

              ms[mi].status = "review";
              ms[mi].result = resultText.slice(0, 2000);
              ms[mi].updatedAt = Date.now();
              await save(ms);

              // Emit completion event
              await emit(
                "mission_completed",
                agentId,
                `${agentId} finished "${m.title}" — awaiting review`,
                "check",
                { missionId: m.id, resultPreview: resultText.slice(0, 100) }
              );

              // Notify Telegram — send the agent's full response as the notification
              // (agent prompts are tuned to produce Telegram-friendly output)
              const telegramMsg = resultText.length > 800
                ? `✅ ${agentId} completed: ${m.title}\n\n${resultText.slice(0, 700)}…\n\n🔗 Full result on dashboard`
                : `✅ ${agentId} completed: ${m.title}\n\n${resultText}`;
              notifyTelegram(telegramMsg);
            }
          })
          .catch(async (err) => {
            const ms = await load();
            const mi = ms.findIndex((x) => x.id === body.id);
            if (mi >= 0) {
              ms[mi].status = "failed";
              ms[mi].error = String(err);
              ms[mi].updatedAt = Date.now();
              await save(ms);

              // Emit failure event
              await emit(
                "mission_failed",
                agentId,
                `${agentId} failed on "${m.title}": ${String(err).slice(0, 100)}`,
                "alert",
                { missionId: m.id }
              );

              // Notify Telegram about failure
              notifyTelegram(
                `❌ Mission Failed\n\nAgent: ${agentId}\nTask: ${m.title}\nError: ${String(err).slice(0, 150)}\n\n🔗 Check dashboard for details`
              );
            }
          });

        return NextResponse.json({ ok: true, message: "Dispatched" });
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
