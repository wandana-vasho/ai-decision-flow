import { inngest } from "./client";
import { getDecision } from "../ai";
import { completeResult, failResult } from "./result-store";
import type { DecisionNodeData, EdgeData, ExecutionLogEntry, Branch } from "../types";

interface WorkflowInput {
  runKey: string;
  nodes: { id: string; data: DecisionNodeData }[];
  edges: { id: string; source: string; target: string; data: EdgeData }[];
  startNodeId: string;
}

const MAX_STEPS = 25; // guards against a cyclic graph looping forever

export const executeWorkflow = inngest.createFunction(
  { id: "execute-decision-workflow", triggers: [{ event: "workflow/execute" }] },
  async ({ event, step }) => {
    const { runKey, nodes, edges, startNodeId } = event.data as WorkflowInput;

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const log: ExecutionLogEntry[] = [];

    try {
      let currentId: string | undefined = startNodeId;
      let stepCount = 0;

      while (currentId && stepCount < MAX_STEPS) {
        const node = nodeById.get(currentId);
        if (!node) break; // dangling edge -- stop cleanly rather than crash

        stepCount++;
        const stepIndex = stepCount; // makes each step.run id unique even if a node repeats in a cycle

        if (node.data.kind === "result") {
          log.push({
            nodeId: node.id,
            nodeLabel: node.data.label,
            timestamp: Date.now(),
          });
          break;
        }

        // Each decision node maps to exactly one Inngest step. Wrapping
        // the AI call in step.run gives it Inngest's built-in retry
        // behavior on failure, and makes the step individually
        // visible/replayable in the Inngest dev server UI.
        const decision: Branch = await step.run(`decide-${stepIndex}-${node.id}`, async () => {
          return getDecision(node.data.prompt ?? "");
        });

        log.push({
          nodeId: node.id,
          nodeLabel: node.data.label,
          prompt: node.data.prompt,
          decision,
          timestamp: Date.now(),
        });

        const nextEdge = edges.find((e) => e.source === currentId && e.data.branch === decision);
        currentId = nextEdge?.target;
      }

      // Write the final result directly -- see result-store.ts for why
      // this doesn't rely on Inngest's own REST API for output.
      await step.run("store-result", async () => {
        completeResult(runKey, log);
      });

      return { log, stepCount };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown workflow error";
      await step.run("store-failure", async () => {
        failResult(runKey, message);
      });
      throw err;
    }
  }
);
