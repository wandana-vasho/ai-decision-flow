"use client";

import { useCallback, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useFlowStore } from "@/lib/flow-store";
import { DecisionNode } from "./DecisionNode";
import { ExecutionPanel } from "./ExecutionPanel";
import { Button } from "@/components/ui/button";
import type { ExecutionLogEntry } from "@/lib/types";
import { Play, Plus, Flag, Save, FolderOpen, Download, Upload, RotateCcw } from "lucide-react";

const nodeTypes: NodeTypes = { decision: DecisionNode };

const START_NODE_ID = "start"; // the demo graph's entry point; a real UI could let you pick this

export function FlowCanvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addDecisionNode,
    addResultNode,
    setExecutionState,
    clearExecutionState,
    saveToLocalStorage,
    loadFromLocalStorage,
    exportJSON,
    importJSON,
    resetToDemo,
  } = useFlowStore();

  const [log, setLog] = useState<ExecutionLogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const findEdgeId = useCallback(
    (sourceId: string, branch: "YES" | "NO") => {
      return edges.find((e) => e.source === sourceId && e.data?.branch === branch)?.id;
    },
    [edges]
  );

  const runWorkflow = useCallback(async () => {
    setError(null);
    setLog([]);
    setIsRunning(true);
    clearExecutionState();

    try {
      const payload = {
        nodes: nodes.map((n) => ({ id: n.id, data: n.data })),
        edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, data: e.data })),
        startNodeId: START_NODE_ID,
      };

      const startRes = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!startRes.ok) throw new Error("Failed to start workflow");
      const { runKey } = await startRes.json();

      // Poll our own result store (see lib/inngest/result-store.ts) --
      // the actual workflow execution already ran through Inngest by
      // this point; this loop is just waiting for that background job
      // to finish and report back.
      let finalLog: ExecutionLogEntry[] | null = null;
      for (let attempt = 0; attempt < 30 && !finalLog; attempt++) {
        await new Promise((r) => setTimeout(r, 700));
        const statusRes = await fetch(`/api/execution-status?runKey=${runKey}`);
        const statusData = await statusRes.json();

        if (statusData.status === "completed") {
          finalLog = statusData.log ?? [];
        } else if (statusData.status === "failed") {
          throw new Error(statusData.error ?? "Workflow run failed inside Inngest.");
        }
      }

      if (!finalLog) {
        throw new Error(
          "Timed out waiting for the Inngest dev server. Is `npx inngest-cli dev` running?"
        );
      }

      // Staggered playback: reveal each step with a short delay and
      // highlight the active node/edge, so execution is genuinely visible
      // rather than just appearing all at once.
      for (let i = 0; i < finalLog.length; i++) {
        const entry = finalLog[i];
        const edgeId = entry.decision ? findEdgeId(entry.nodeId, entry.decision) : undefined;
        setExecutionState(entry.nodeId, edgeId ? [edgeId] : []);
        setLog((prev) => [...prev, entry]);
        await new Promise((r) => setTimeout(r, 600));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error running workflow");
    } finally {
      clearExecutionState();
      setIsRunning(false);
    }
  }, [nodes, edges, clearExecutionState, setExecutionState, findEdgeId]);

  const handleExport = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workflow.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importJSON(reader.result as string);
        setError(null);
      } catch {
        setError("That file isn't valid workflow JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="flex h-screen w-screen">
      <div className="flex-1 flex flex-col">
        <div className="border-b border-border bg-card px-4 py-2 flex items-center gap-2 flex-wrap">
          <Button size="sm" onClick={runWorkflow} disabled={isRunning}>
            <Play size={14} /> {isRunning ? "Running…" : "Run Workflow"}
          </Button>
          <div className="w-px h-5 bg-border mx-1" />
          <Button size="sm" variant="outline" onClick={addDecisionNode}>
            <Plus size={14} /> Decision Node
          </Button>
          <Button size="sm" variant="outline" onClick={addResultNode}>
            <Flag size={14} /> Result Node
          </Button>
          <div className="w-px h-5 bg-border mx-1" />
          <Button size="sm" variant="ghost" onClick={saveToLocalStorage}>
            <Save size={14} /> Save
          </Button>
          <Button size="sm" variant="ghost" onClick={loadFromLocalStorage}>
            <FolderOpen size={14} /> Load
          </Button>
          <Button size="sm" variant="ghost" onClick={handleExport}>
            <Download size={14} /> Export
          </Button>
          <Button size="sm" variant="ghost" onClick={handleImportClick}>
            <Upload size={14} /> Import
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button size="sm" variant="ghost" onClick={resetToDemo}>
            <RotateCcw size={14} /> Reset Demo
          </Button>
        </div>

        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            colorMode="dark"
          >
            <Background />
            <Controls />
            <MiniMap pannable zoomable className="!bg-card" />
          </ReactFlow>
        </div>
      </div>

      <ExecutionPanel log={log} isRunning={isRunning} error={error} />
    </div>
  );
}
