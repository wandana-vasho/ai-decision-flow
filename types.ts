export type NodeKind = "decision" | "result";

export interface DecisionNodeData {
  [key: string]: unknown;
  kind: NodeKind;
  label: string;
  prompt?: string; // only used when kind === "decision"
}

export type Branch = "YES" | "NO";

export interface EdgeData {
  [key: string]: unknown;
  branch: Branch;
}

export interface ExecutionLogEntry {
  nodeId: string;
  nodeLabel: string;
  prompt?: string;
  decision?: Branch;
  timestamp: number;
}

export interface WorkflowExport {
  nodes: { id: string; type: string; position: { x: number; y: number }; data: DecisionNodeData }[];
  edges: { id: string; source: string; target: string; sourceHandle: string | null; data: EdgeData }[];
}
