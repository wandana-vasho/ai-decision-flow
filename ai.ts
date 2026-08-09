/**
 * lib/ai.ts -- the single function every decision node calls.
 *
 * Simulated by default (no OpenAI key required to run or test this
 * project). When a real OPENAI_API_KEY is set, it automatically switches
 * to a real call -- nothing else in the codebase needs to change. This
 * mirrors the same pattern used in the background-job assignment: isolate
 * the "real API call" behind one function so simulation and reality are
 * interchangeable.
 */

import OpenAI from "openai";

export type Decision = "YES" | "NO";

const SYSTEM_PROMPT =
  "You are a strict binary classifier. Given a question, respond with " +
  "EXACTLY one word: YES or NO. No punctuation, no explanation, no other text.";

/**
 * Deterministic-ish simulation: hashes the prompt text to consistently
 * return the same answer for the same prompt (so re-running a workflow
 * with unchanged prompts gives reproducible demo behavior), while still
 * varying across different prompts.
 */
function simulateDecision(prompt: string): Decision {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2 === 0 ? "YES" : "NO";
}

export async function getDecision(prompt: string): Promise<Decision> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    // Simulated path -- no key, no network call, no cost.
    await new Promise((r) => setTimeout(r, 400)); // mimic real latency for the UI
    return simulateDecision(prompt);
  }

  // Real path -- only runs if a real key is present.
  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    max_tokens: 5,
    temperature: 0,
  });

  const raw = response.choices[0]?.message?.content?.trim().toUpperCase() ?? "";
  return raw.startsWith("Y") ? "YES" : "NO";
}
