"use client";

import { create } from "zustand";
import {
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from "@xyflow/react";
import { v4 as uuid } from "uuid";
import type { DecisionNodeData, EdgeData, Branch } from "./types";

const STORAGE_KEY = "ai-decision-flow-graph";

interface FlowState {
  nodes: Node<DecisionNodeData>[];
  edges: Edge<EdgeData>[];
  executingNodeId: string | null;
  executedEdgeIds: string[];

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  addDecisionNode: () => void;
  addResultNode: () => void;
  updateNodeData: (id: string, data: Partial<DecisionNodeData>) => void;
  deleteNode: (id: string) => void;

  setExecutionState: (nodeId: string | null, edgeIds: string[]) => void;
  clearExecutionState: () => void;

  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => void;
  exportJSON: () => string;
  importJSON: (json: string) => void;
  resetToDemo: () => void;
}

const DEMO_NODES: Node<DecisionNodeData>[] = [
  {
    id: "start",
    type: "decision",
    position: { x: 100, y: 150 },
    data: { kind: "decision", label: "Support or Sales?", prompt: "Is this a support request?" },
  },
  {
    id: "support",
    type: "decision",
    position: { x: 450, y: 50 },
    data: { kind: "result", label: "Support Node" },
  },
  {
    id: "sales",
    type: "decision",
    position: { x: 450, y: 280 },
    data: { kind: "result", label: "Sales Node" },
  },
];

const DEMO_EDGES: Edge<EdgeData>[] = [
  {
    id: "e-start-support",
    source: "start",
    target: "support",
    sourceHandle: "yes",
    data: { branch: "YES" },
    style: { stroke: "#22c55e", strokeWidth: 2 },
    label: "YES",
  },
  {
    id: "e-start-sales",
    source: "start",
    target: "sales",
    sourceHandle: "no",
    data: { branch: "NO" },
    style: { stroke: "#ef4444", strokeWidth: 2 },
    label: "NO",
  },
];

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: DEMO_NODES,
  edges: DEMO_EDGES,
  executingNodeId: null,
  executedEdgeIds: [],

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) as Node<DecisionNodeData>[] });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) as Edge<EdgeData>[] });
  },

  onConnect: (connection) => {
    const branch: Branch = connection.sourceHandle === "no" ? "NO" : "YES";
    const styled: Edge<EdgeData> = {
      ...connection,
      id: uuid(),
      data: { branch },
      style: { stroke: branch === "YES" ? "#22c55e" : "#ef4444", strokeWidth: 2 },
      label: branch,
    } as Edge<EdgeData>;
    set({ edges: addEdge(styled, get().edges) });
  },

  addDecisionNode: () => {
    const id = uuid();
    const newNode: Node<DecisionNodeData> = {
      id,
      type: "decision",
      position: { x: 250 + Math.random() * 100, y: 150 + Math.random() * 200 },
      data: { kind: "decision", label: "New Decision", prompt: "Is this...?" },
    };
    set({ nodes: [...get().nodes, newNode] });
  },

  addResultNode: () => {
    const id = uuid();
    const newNode: Node<DecisionNodeData> = {
      id,
      type: "decision",
      position: { x: 250 + Math.random() * 100, y: 150 + Math.random() * 200 },
      data: { kind: "result", label: "Result" },
    };
    set({ nodes: [...get().nodes, newNode] });
  },

  updateNodeData: (id, data) => {
    set({
      nodes: get().nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...data } } : n)),
    });
  },

  deleteNode: (id) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
    });
  },

  setExecutionState: (nodeId, edgeIds) => {
    set({ executingNodeId: nodeId, executedEdgeIds: edgeIds });
  },

  clearExecutionState: () => {
    set({ executingNodeId: null, executedEdgeIds: [] });
  },

  saveToLocalStorage: () => {
    const { nodes, edges } = get();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
  },

  loadFromLocalStorage: () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const { nodes, edges } = JSON.parse(raw);
      set({ nodes, edges });
    } catch {
      // corrupt storage -- ignore, keep current state
    }
  },

  exportJSON: () => {
    const { nodes, edges } = get();
    return JSON.stringify({ nodes, edges }, null, 2);
  },

  importJSON: (json) => {
    try {
      const { nodes, edges } = JSON.parse(json);
      set({ nodes, edges });
    } catch {
      throw new Error("Invalid workflow JSON");
    }
  },

  resetToDemo: () => {
    set({ nodes: DEMO_NODES, edges: DEMO_EDGES });
  },
}));
