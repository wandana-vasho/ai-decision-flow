# AI Decision Flow

**Wandana Vasho · Backend AI Engineering**

A visual AI workflow builder: each node is an AI decision step that
returns `YES` or `NO`, the frontend visualizes and edits the flow with
React Flow, and execution runs as a real background job through Inngest.

## The pattern

```
Frontend (React Flow canvas)
  │  Design the graph: decision nodes with editable prompts,
  │  YES/NO edges, result (terminal) nodes.
  │
  ▼
POST /api/execute  →  inngest.send("workflow/execute")
  │
  ▼
Inngest function (app/api/inngest/route.ts + lib/inngest/functions.ts)
  │  For each node:
  │    - decision node  → step.run() calls the AI, gets YES/NO,
  │                        follows the matching edge
  │    - result node    → terminal, execution stops
  │  Tracks full execution order in a log.
  │
  ▼
Frontend polls GET /api/execution-status until the run completes,
then plays back the log with staggered highlighting on the canvas.
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment (optional)

```bash
cp .env.example .env.local
```

`OPENAI_API_KEY` is **optional**. Without it, decision nodes use a
simulated AI response (deterministic per-prompt, ~400ms delay to feel
real) — the whole app runs and is fully testable with zero API cost.
Add a real key to switch every decision node to a real OpenAI call,
with no other code changes.

### 3. Run the Inngest dev server

In one terminal:

```bash
npx inngest-cli@latest dev
```

This starts the Inngest dev server at `http://localhost:8288` — a
local dashboard where you can watch functions run, inspect each step,
and see retries in real time.

### 4. Run the Next.js app

In a second terminal:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Using the app

- A demo graph loads by default: "Is this a support request?" →
  branches to a **Support** or **Sales** result node.
- **Edit prompts** directly in each decision node's text box.
- **Add nodes** with the toolbar buttons (Decision / Result).
- **Connect nodes**: drag from a node's green (YES) or red (NO) handle
  to another node's left handle — the edge is automatically typed
  based on which handle you dragged from.
- **Run Workflow** sends the graph to Inngest, which executes it node
  by node, and the execution log panel (right side) fills in as each
  step completes, with the active node/edge highlighted on the canvas.
- **Save / Load** persist the graph to your browser's local storage.
- **Export / Import** download or upload the graph as a `.json` file.

## Architecture notes

- **Each decision node is a real Inngest step** (`step.run`), not just
  a function call inside a loop — this gives it Inngest's built-in
  retry behavior on failure, and makes it individually visible and
  replayable in the Inngest dev server's UI. This is what "map to an
  Inngest step" means concretely, not just calling code from inside
  one big function.
- **Execution order is graph-driven, not linear**: the workflow
  doesn't run nodes 1-2-3 in sequence — it starts at the entry node,
  and at every decision node the AI's YES/NO answer determines which
  edge (and therefore which node) runs next. A cyclic graph is
  possible; a `MAX_STEPS` guard prevents an infinite loop.
- **The AI call is isolated in one function** (`lib/ai.ts`) specifically
  so simulated-vs-real is a one-line environment variable, not a
  code change.

## Honest limitations

- **No real-time step streaming from Inngest to the browser** — the
  frontend polls for the final result, then replays the execution log
  with a staggered animation, rather than genuinely streaming
  step-by-step. A production version would use Inngest's realtime/
  webhooks features for true live updates.
- **The graph is single-tenant, browser-local** — no backend database
  persisting workflows across devices or users; Save/Load uses
  `localStorage`, and Export/Import (JSON file) is the portable path.
- **No cycle-detection beyond a step-count cap** — a genuinely
  malformed graph (e.g. a tight infinite loop) will run until
  `MAX_STEPS` (25) rather than being rejected up front.
