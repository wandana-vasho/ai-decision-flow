import { NextRequest, NextResponse } from "next/server";
import { getResult } from "@/lib/inngest/result-store";

export async function GET(req: NextRequest) {
  const runKey = req.nextUrl.searchParams.get("runKey");
  if (!runKey) {
    return NextResponse.json({ error: "runKey is required" }, { status: 400 });
  }

  const result = getResult(runKey);
  if (!result) {
    return NextResponse.json({ status: "unknown" });
  }

  return NextResponse.json(result);
}
