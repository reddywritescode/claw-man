# Claw-Man

**Mission Control for your [OpenClaw](https://openclaw.ai) AI agents.**

Monitor, dispatch, and manage all your AI agents from one dashboard. See what they're doing, track missions through a Kanban board, get Telegram notifications when tasks complete, and keep everything under control.

### Landing Page

![Landing Page](./images/home.png)

### Mission Control Dashboard

Monitor all your agents, recent missions, and live activity feed in one view. Dispatch tasks to any agent with a single click.

![Dashboard](./images/dashboard.png)

### Kanban Mission Board

Track every task through its lifecycle -- from queued to done. Click any card to see full agent output, errors, and timeline.

![Mission Board](./images/tasks.png)

## Features

- **Agent Roster** -- See all your OpenClaw agents, their model, token usage, and status at a glance
- **Mission Kanban Board** -- Create tasks, assign them to agents, and track them through Queued > Assigned > In Progress > Review > Done
- **Click-to-View Results** -- Click any mission tile to see full details, agent output, timeline, and errors
- **Live Activity Feed** -- Real-time feed of agent activity, mission events, and system logs
- **Dispatch Bar** -- Quick-dispatch tasks to any agent directly from the dashboard
- **Telegram Notifications** -- Get notified on Telegram when agents complete or fail tasks
- **Multi-Agent Support** -- Each agent gets its own identity, prompt, and role (researcher, writer, coder, support, etc.)
- **Agent Templates** -- Structured `SOUL.md`, `IDENTITY.md`, and `PROMPT.md` for each agent role
- **Gateway Health** -- Monitor your OpenClaw gateway, channels, and connection status

## Prerequisites

- **Node.js** 18+
- **[OpenClaw](https://openclaw.ai)** installed and running (`npm install -g openclaw`)
- At least one OpenClaw agent configured (`openclaw agents list`)

## Quick Start

```bash
# Clone the repo
git clone https://github.com/reddywritescode/claw-man.git
cd claw-man

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and you'll see your Mission Control dashboard.

## Setup

### 1. Install OpenClaw

```bash
npm install -g openclaw
openclaw setup
```

Follow the interactive setup to configure your API key and gateway.

### 2. Create Agents

Claw-Man ships with 5 agent templates. Deploy them to your OpenClaw instance:

```bash
# Add agents (if you haven't already)
openclaw agents add researcher --non-interactive
openclaw agents add writer --non-interactive
openclaw agents add coder --non-interactive
openclaw agents add support --non-interactive

# Deploy the role-specific prompts to each agent's workspace
npm run deploy-agents
```

### 3. Configure Telegram Notifications (Optional)

To receive task completion notifications on Telegram:

```bash
# Set up Telegram bot
openclaw configure --section channels
# Choose Telegram, paste your BotFather token

# Send a message to your bot on Telegram (so it knows your chat ID)
# Claw-Man will auto-discover the chat ID on first notification
```

### 4. Set a Cost-Effective Model (Optional)

By default agents use the model from your OpenClaw config. To switch to a cheaper model:

```bash
openclaw config set "agents.defaults.models" '{"anthropic/claude-sonnet-4-5": {"alias": "sonnet"}}' --json
openclaw gateway restart
```

## Project Structure

```
claw-man/
  agents/                    # Agent templates (deploy to OpenClaw workspaces)
    main/                    # Lead/orchestrator agent
    researcher/              # Research & analysis specialist
    writer/                  # Content writing specialist
    coder/                   # Software engineering specialist
    support/                 # Customer support specialist
  scripts/
    deploy-agents.mjs        # Deploy agent templates to OpenClaw
  src/
    app/
      page.tsx               # Landing page
      dashboard/
        page.tsx             # Main Mission Control dashboard
        agents/page.tsx      # Agent roster & management
        missions/page.tsx    # Kanban mission board
        feed/page.tsx        # Live activity feed
        settings/page.tsx    # Gateway & settings overview
      api/
        agents/route.ts      # Agents API (list, add, delete)
        missions/route.ts    # Missions API (CRUD, execute, notifications)
        feed/route.ts        # Activity feed API
        health/route.ts      # Gateway health API
    lib/
      cli.ts                 # OpenClaw CLI wrapper + Telegram notifications
      events.ts              # Application event system
      utils.ts               # UI utilities
```

## Agent Templates

Each agent has structured workspace files:

| File | Purpose |
|------|---------|
| `SOUL.md` | Core personality, behavior rules, communication style |
| `IDENTITY.md` | Name, emoji, vibe |
| `PROMPT.md` | Role-specific instructions, output formats, task routing |

To create your own agent, add a new folder under `agents/` with these three files, then run `npm run deploy-agents`.

## Tech Stack

- **[Next.js 15](https://nextjs.org)** (App Router) -- React framework
- **[Tailwind CSS v4](https://tailwindcss.com)** -- Styling
- **[Lucide React](https://lucide.dev)** -- Icons
- **[OpenClaw](https://openclaw.ai)** -- AI agent runtime

## How It Works

Claw-Man is a **read-and-dispatch layer** on top of OpenClaw. It doesn't replace OpenClaw -- it gives you a visual dashboard to:

1. **Monitor** -- Fetches agent data, sessions, and logs via `openclaw` CLI commands (server-side)
2. **Dispatch** -- Sends tasks to agents via `openclaw agent --message "..."` 
3. **Track** -- Stores missions locally in `~/.claw-man/missions.json`
4. **Notify** -- Sends Telegram messages via the Bot API when tasks complete

All agent execution happens through OpenClaw's gateway. Claw-Man just makes it visible.

## License

MIT

## Credits

Built on top of [OpenClaw](https://openclaw.ai) -- the open-source AI agent gateway.
