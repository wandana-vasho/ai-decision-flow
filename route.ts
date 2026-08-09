import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { inngest } from "@/lib/inngest/client";
import { initResult } from "@/lib/inngest/result-store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { nodes, edges, startNodeId } = body;

  if (!startNodeId) {
    return NextResponse.json({ error: "startNodeId is required" }, { status: 400 });
  }

  const runKey = randomUUID();
  initResult(runKey);

  await inngest.send({
    name: "workflow/execute",
    data: { runKey, nodes, edges, startNodeId },
  });

  return NextResponse.json({ runKey });
}