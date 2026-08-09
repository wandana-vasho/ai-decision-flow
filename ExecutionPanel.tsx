"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { ExecutionLogEntry } from "@/lib/types";
import { CheckCircle2, XCircle, Flag, Loader2 } from "lucide-react";

interface Props {
  log: ExecutionLogEntry[];
  isRunning: boolean;
  error: string | null;
}

export function ExecutionPanel({ log, isRunning, error }: Props) {
  return (
    <div className="w-80 border-l border-border bg-card flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold">Execution Log</h2>
        {isRunning && <Loader2 size={14} className="animate-spin text-primary" />}
      </div>

      <ScrollArea className="flex-1 px-4 py-3">
        {error && (
          <div className="text-xs text-red-400 bg-red-950/40 border border-red-900 rounded-md p-2 mb-3">
            {error}
          </div>
        )}

        {log.length === 0 && !isRunning && !error && (
          <p className="text-xs text-muted-foreground">
            Run the workflow to see each node&apos;s decision here, in order.
          </p>
        )}

        <div className="space-y-3">
          {log.map((entry, i) => (
            <div key={`${entry.nodeId}-${i}`} className="text-xs border border-border rounded-md p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold">
                  {i + 1}. {entry.nodeLabel}
                </span>
                {entry.decision ? (
                  entry.decision === "YES" ? (
                    <Badge variant="success" className="bg-green-600/20 text-green-400 border-green-600/40">
                      <CheckCircle2 size={10} className="mr-1" /> YES
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="bg-red-600/20 text-red-400 border-red-600/40">
                      <XCircle size={10} className="mr-1" /> NO
                    </Badge>
                  )
                ) : (
                  <Badge variant="outline">
                    <Flag size={10} className="mr-1" /> END
                  </Badge>
                )}
              </div>
              {entry.prompt && (
                <p className="text-muted-foreground italic">&quot;{entry.prompt}&quot;</p>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
