import { DurableObject } from "cloudflare:workers";
import saved from "./knowledge.json";
import { buildPrompt } from "./prompt.js";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const KNOWLEDGE = "https://debojitbanik.com/api/chat-knowledge";

const DAILY_QUESTIONS = 20;
const MAX_TURNS = 12;
const MAX_QUESTION = 1000;
const MAX_ANSWER = 4000;

/** Sites that may use the chat: the website, its preview addresses, this app and local development. */
const allowed = (origin, self) =>
  origin === self ||
  /^https:\/\/((www|chat)\.)?debojitbanik\.com$/.test(origin) ||
  /^https:\/\/([\w-]+\.)?debojit\.pages\.dev$/.test(origin) ||
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

/** Returns the conversation to send to the model, or null if the request isn't a valid one. */
export const readMessages = (body) => {
  if (!Array.isArray(body?.messages)) return null;
  const messages = body.messages.slice(-MAX_TURNS);
  const valid = messages.every(
    (m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim(),
  );
  const last = messages.at(-1);
  if (!valid || last?.role !== "user" || last.content.length > MAX_QUESTION) return null;
  while (messages[0].role !== "user") messages.shift();
  return messages.map(({ role, content }) => ({ role, content: content.slice(0, MAX_ANSWER) }));
};

/** Builds the prompt from the website's synced content and newest posts, or from the saved copy, and says which. */
export const loadKnowledge = async () => {
  try {
    const response = await fetch(KNOWLEDGE, {
      signal: AbortSignal.timeout(3000),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 60, "300-599": 0 } },
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const site = await response.json();
    // Builds the prompt here so that unexpected content also falls back to the saved copy.
    const prompt = buildPrompt({ ...site, videos: site.videos ?? saved.videos, substackPosts: site.substackPosts ?? saved.substackPosts });
    return { source: "website", syncedAt: site.syncedAt ?? null, prompt };
  } catch (error) {
    console.error("Using the saved copy of the website's content:", error);
    return { source: "backup", savedAt: saved.savedAt, prompt: buildPrompt(saved) };
  }
};

/** Turns the model's event stream into one that carries only text: data: {"text":"..."} */
export const textEvents = () => {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  const send = (controller, event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
  const read = (line, controller) => {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    try {
      const chunk = JSON.parse(data);
      const text = chunk.choices?.[0]?.delta?.content ?? chunk.response;
      if (text) send(controller, { text });
    } catch {
      console.error("Unreadable event from the model:", data.slice(0, 200));
    }
  };
  return new TransformStream({
    transform(bytes, controller) {
      buffer += decoder.decode(bytes, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) read(line, controller);
    },
    flush(controller) {
      read(buffer, controller);
      send(controller, { done: true });
    },
  });
};

/** Counts each visitor's questions. Starts again at 00:00 UTC, when the Workers AI allowance resets. */
export class DailyCount extends DurableObject {
  /** Counts one question, or returns false if the visitor has none left today. */
  async take(visitor) {
    const { storage } = this.ctx;
    const today = new Date().toISOString().slice(0, 10);
    if ((await storage.get("day")) !== today) {
      await storage.deleteAll();
      await storage.put("day", today);
    }
    const key = `visitor:${visitor}`;
    const asked = (await storage.get(key)) ?? 0;
    if (asked >= DAILY_QUESTIONS) return false;
    await storage.put(key, asked + 1);
    return true;
  }
}

/** One home connection has a whole block of IPv6 addresses, so they count as one visitor. */
export const visitorKey = (ip) => {
  if (!ip.includes(":")) return ip;
  const [start, end] = ip.split("::");
  const left = start ? start.split(":") : [];
  const right = end ? end.split(":") : [];
  const groups = end === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return groups.slice(0, 4).join(":");
};

/** Tells the website's admin page which copy of the content the assistant is using. */
const status = async (cors) => {
  const { source, syncedAt, savedAt } = await loadKnowledge();
  return Response.json({ source, syncedAt, savedAt }, { headers: { ...cors, "Cache-Control": "no-store" } });
};

const chat = async (request, env, cors) => {
  const fail = (status, error) => Response.json({ error }, { status, headers: cors });

  const messages = readMessages(await request.json().catch(() => null));
  if (!messages) return fail(400, `Send a question of up to ${MAX_QUESTION} characters.`);

  const visitor = visitorKey(request.headers.get("CF-Connecting-IP") ?? "unknown");
  if (!(await env.VISITOR_LIMIT.limit({ key: visitor })).success || !(await env.TOTAL_LIMIT.limit({ key: "all" })).success) {
    return fail(429, "That's a lot of questions at once. Please try again in a minute.");
  }
  // If the counter itself fails, the limits above still apply.
  const allowedToday = await env.DAILY_COUNT.getByName("all").take(visitor).catch((error) => {
    console.error("The daily count failed:", error);
    return true;
  });
  if (!allowedToday) {
    return fail(429, "You've asked all your questions for today. Please come back tomorrow, or email debojitkangsabanik@gmail.com.");
  }

  try {
    const stream = await env.AI.run(MODEL, {
      messages: [{ role: "system", content: (await loadKnowledge()).prompt }, ...messages],
      stream: true,
      max_tokens: 900,
      temperature: 0.4,
      chat_template_kwargs: { enable_thinking: false },
    });
    return new Response(stream.pipeThrough(textEvents()), {
      headers: { ...cors, "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("The model failed:", error);
    if (/daily free allocation/i.test(error?.message)) {
      return fail(503, "I've answered all the questions I can today. Please come back tomorrow, or email debojitkangsabanik@gmail.com.");
    }
    return fail(502, "I couldn't answer that just now. Please try again in a moment.");
  }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat" && url.pathname !== "/api/status") return new Response("Not found", { status: 404 });

    const origin = request.headers.get("Origin");
    if (origin && !allowed(origin, url.origin)) return new Response("Not allowed", { status: 403 });
    const cors = {
      Vary: "Origin",
      ...(origin && {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      }),
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/api/status") return status(cors);
    if (request.method !== "POST") return new Response("Use POST", { status: 405, headers: { ...cors, Allow: "POST" } });
    return chat(request, env, cors);
  },
};
