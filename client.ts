import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "ai-decision-flow",
  isDev: true,
  baseUrl: process.env.INNGEST_DEV_SERVER_URL ?? "http://127.0.0.1:8288",
});