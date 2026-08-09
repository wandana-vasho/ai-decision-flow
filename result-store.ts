import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";
import type { ExecutionLogEntry } from "../types";

const STORE_DIR = join(process.cwd(), ".workflow-runs");

interface ResultEntry {
  status: "running" | "completed" | "failed";
  log?: ExecutionLogEntry[];
  error?: string;
}

function ensureDir() {
  if (!existsSync(STORE_DIR)) {
    mkdirSync(STORE_DIR, { recursive: true });
  }
}

function pathFor(runKey: string): string {
  return join(STORE_DIR, `${runKey}.json`);
}

export function initResult(runKey: string) {
  ensureDir();
  writeFileSync(pathFor(runKey), JSON.stringify({ status: "running" } satisfies ResultEntry));
}

export function completeResult(runKey: string, log: ExecutionLogEntry[]) {
  ensureDir();
  writeFileSync(pathFor(runKey), JSON.stringify({ status: "completed", log } satisfies ResultEntry));
}

export function failResult(runKey: string, error: string) {
  ensureDir();
  writeFileSync(pathFor(runKey), JSON.stringify({ status: "failed", error } satisfies ResultEntry));
}

export function getResult(runKey: string): ResultEntry | undefined {
  const path = pathFor(runKey);
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    return undefined;
  }
}