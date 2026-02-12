#!/usr/bin/env node
/**
 * Deploy agent templates from agents/ to their OpenClaw workspaces.
 * 
 * Usage: npm run deploy-agents
 * 
 * Copies SOUL.md, IDENTITY.md, PROMPT.md, TOOLS.md, HEARTBEAT.md
 * from agents/{id}/ to ~/.openclaw/workspace-{id}/
 * 
 * The "main" agent uses the workspace path from `openclaw agents list`.
 */
import { execSync } from "child_process";
import { readdirSync, copyFileSync, existsSync, statSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const AGENTS_DIR = join(import.meta.dirname, "..", "agents");
const HOME = homedir();

// Files we deploy (order matters for display, not function)
const DEPLOY_FILES = [
  "SOUL.md",
  "IDENTITY.md",
  "PROMPT.md",
  "TOOLS.md",
  "HEARTBEAT.md",
];

// Get agent workspace mappings from OpenClaw
let agentWorkspaces = {};
try {
  const raw = execSync("openclaw agents list --json", { encoding: "utf-8" });
  const agents = JSON.parse(raw);
  for (const a of agents) {
    agentWorkspaces[a.id] = a.workspace;
  }
} catch (e) {
  console.error("⚠️  Could not fetch agent list from OpenClaw. Using defaults.");
}

// Read template directories
const templateDirs = readdirSync(AGENTS_DIR).filter((f) => {
  const p = join(AGENTS_DIR, f);
  return statSync(p).isDirectory();
});

console.log(`\n🦞 Claw-Man Agent Deployer\n`);
console.log(`Found ${templateDirs.length} agent templates: ${templateDirs.join(", ")}\n`);

let deployed = 0;
let skipped = 0;

for (const agentId of templateDirs) {
  const srcDir = join(AGENTS_DIR, agentId);
  const workspace =
    agentWorkspaces[agentId] ||
    join(HOME, `.openclaw/workspace-${agentId}`);

  if (!existsSync(workspace)) {
    console.log(`  ⏭  ${agentId}: workspace not found at ${workspace} — skipping`);
    skipped++;
    continue;
  }

  const files = DEPLOY_FILES.filter((f) => existsSync(join(srcDir, f)));
  for (const file of files) {
    copyFileSync(join(srcDir, file), join(workspace, file));
  }

  console.log(`  ✅ ${agentId}: deployed ${files.length} files → ${workspace.replace(HOME, "~")}`);
  deployed++;
}

console.log(`\n✨ Done. ${deployed} agents deployed, ${skipped} skipped.\n`);
