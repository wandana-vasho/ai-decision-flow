"use client";

import { memo, useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFlowStore } from "@/lib/flow-store";
import { X, GitBranch, Flag } from "lucide-react";
import type { DecisionNodeData } from "@/lib/types";

function DecisionNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as DecisionNodeData;
  const updateNodeData = useFlowStore((s) => s.updateNodeData);
  const deleteNode = useFlowStore((s) => s.deleteNode);
  const executingNodeId = useFlowStore((s) => s.executingNodeId);
  const isExecuting = executingNodeId === id;

  const [label, setLabel] = useState(nodeData.label);

  const isDecision = nodeData.kind === "decision";

  return (
    <div
      className={`rounded-lg border bg-card shadow-md w-64 transition-all ${
        selected ? "ring-2 ring-primary" : ""
      } ${isExecuting ? "ring-2 ring-yellow-400 shadow-yellow-400/50 shadow-lg" : ""}`}
    >
      {/* Target handle -- every node except the implicit start can receive an edge */}
      <Handle type="target" position={Position.Left} className="!bg-muted-foreground !w-3 !h-3" />

      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {isDecision ? <GitBranch size={12} /> : <Flag size={12} />}
          {isDecision ? "Decision" : "Result"}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5"
          onClick={() => deleteNode(id)}
        >
          <X size={12} />
        </Button>
      </div>

      <div className="p-3 space-y-2">
        <input
          className="w-full bg-transparent text-sm font-semibold outline-none border-b border-transparent focus:border-border pb-1"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={() => updateNodeData(id, { label })}
        />

        {isDecision && (
          <Textarea
            className="text-xs resize-none nodrag"
            rows={3}
            placeholder="Is this...?"
            value={nodeData.prompt ?? ""}
            onChange={(e) => updateNodeData(id, { prompt: e.target.value })}
          />
        )}
      </div>

      {isDecision && (
        <div className="flex justify-between px-3 pb-2 text-[10px]">
          <Badge variant="success" className="bg-green-600/20 text-green-400 border-green-600/40">
            YES →
          </Badge>
          <Badge variant="destructive" className="bg-red-600/20 text-red-400 border-red-600/40">
            NO →
          </Badge>
        </div>
      )}

      {/* Two distinct source handles -- this IS the YES/NO edge-type
          mechanism: which handle a connection is dragged from determines
          data.branch on the resulting edge (see flow-store.ts onConnect). */}
      {isDecision && (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="yes"
            style={{ top: "38%" }}
            className="!bg-green-500 !w-3 !h-3"
          />
          <Handle
            type="source"
            position={Position.Right}
            id="no"
            style={{ top: "62%" }}
            className="!bg-red-500 !w-3 !h-3"
          />
        </>
      )}
    </div>
  );
}

export const DecisionNode = memo(DecisionNodeComponent);
