import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

// Wrangler imports JSON without an attribute; Node needs one. Node also lacks Cloudflare's own module.
registerHooks({
  resolve: (name, context, next) =>
    name === "cloudflare:workers"
      ? { url: "data:text/javascript,export class DurableObject { constructor(ctx) { this.ctx = ctx } }", shortCircuit: true }
      : next(name, context),
  load: (url, context, next) =>
    url.endsWith(".json")
      ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` }
      : next(url, context),
});
const { default: worker, DailyCount, loadKnowledge, readMessages, textEvents, visitorKey } = await import("../src/index.js");
const { buildPrompt } = await import("../src/prompt.js");

const yes = { limit: async () => ({ success: true }) };
const no = { limit: async () => ({ success: false }) };
const daily = (take) => ({ getByName: () => ({ take }) });
const ask = (body, env = {}, origin = "https://debojitbanik.com") =>
  worker.fetch(
    new Request("https://chat.debojitbanik.com/api/chat", { method: "POST", headers: { Origin: origin }, body: JSON.stringify(body) }),
    { VISITOR_LIMIT: yes, TOTAL_LIMIT: yes, DAILY_COUNT: daily(async () => true), ...env },
  );
const question = { messages: [{ role: "user", content: "Hi" }] };

const saved = JSON.parse(readFileSync(new URL("../src/knowledge.json", import.meta.url)));
const website = (reply) => { globalThis.fetch = async () => reply(); };
website(() => new Response("down", { status: 503 }));

test("the prompt holds the current role, every project and every article", () => {
  const prompt = buildPrompt(saved);
  assert.match(prompt, /Mphasis, February 2026 to December 2026/);
  for (const { name } of saved.projects) assert.ok(prompt.includes(name));
  for (const { url, text } of saved.articles) assert.ok(prompt.includes(url) && prompt.includes(text));
});

test("synced content replaces the saved copy", async () => {
  website(() => Response.json({ ...saved, facts: "- New fact", videos: null, substackPosts: [], xPosts: [{ id: "1", text: "a\n\nb" }] }));
  const { prompt } = await loadKnowledge();
  assert.ok(prompt.includes("New fact") && prompt.includes("[Post](https://x.com/dkbanik/status/1): a b"));
  assert.ok(prompt.includes(saved.videos[0].title), "saved videos fill in for a feed that failed");
});

test("the saved copy is used when the website fails or sends something else", async () => {
  for (const reply of [() => new Response("down", { status: 503 }), () => new Response("<html>"), () => Response.json({})]) {
    website(reply);
    assert.ok((await loadKnowledge()).prompt.includes(saved.articles[0].text));
  }
});

test("the status says which copy is in use", async () => {
  const status = async () =>
    (await worker.fetch(new Request("https://chat.debojitbanik.com/api/status", { headers: { Origin: "https://debojitbanik.com" } }), {})).json();
  website(() => Response.json({ ...saved, syncedAt: "2026-12-26T06:00:00.000Z" }));
  assert.deepEqual(await status(), { source: "website", syncedAt: "2026-12-26T06:00:00.000Z" });
  website(() => new Response("down", { status: 503 }));
  assert.deepEqual(await status(), { source: "backup", savedAt: saved.savedAt });
  assert.ok(Date.parse(saved.savedAt));
});

test("bad conversations are refused", () => {
  for (const body of [null, {}, { messages: [] }, { messages: [{ role: "system", content: "x" }] },
    { messages: [{ role: "assistant", content: "x" }] }, { messages: [{ role: "user", content: "x".repeat(1001) }] }]) {
    assert.equal(readMessages(body), null);
  }
});

test("long conversations are cut and still start with the visitor", () => {
  const messages = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `${i}` }));
  const kept = readMessages({ messages });
  assert.equal(kept[0].role, "user");
  assert.equal(kept.at(-1).content, "20");
  assert.ok(kept.length <= 12);
});

test("other websites and too many questions are refused", async () => {
  assert.equal((await ask(question, {}, "https://example.com")).status, 403);
  assert.equal((await ask(question, {}, "https://debojitbanik.com.example.com")).status, 403);
  assert.equal((await ask(question, { VISITOR_LIMIT: no })).status, 429);
});

test("each visitor gets 20 questions a day", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-26T23:00:00Z") });
  const map = new Map();
  const storage = { get: async (k) => map.get(k), put: async (k, v) => void map.set(k, v), deleteAll: async () => map.clear() };
  const count = new DailyCount({ storage });
  for (let i = 0; i < 20; i++) assert.equal(await count.take("a"), true);
  assert.equal(await count.take("a"), false);
  assert.equal(await count.take("b"), true, "another visitor still can");
  t.mock.timers.setTime(Date.parse("2026-12-27T00:00:01Z"));
  assert.equal(await count.take("a"), true, "a new day starts again");
});

test("a visitor out of questions is told to come back tomorrow", async () => {
  const response = await ask(question, { DAILY_COUNT: daily(async () => false) });
  assert.equal(response.status, 429);
  assert.match(await response.text(), /tomorrow/);
});

test("a broken daily count doesn't stop the chat", async () => {
  const response = await ask(question, { DAILY_COUNT: daily(async () => { throw new Error("down"); }) });
  assert.equal(response.status, 502, "it got as far as the model, which is missing here");
});

test("IPv6 addresses from one connection count as one visitor", () => {
  assert.equal(visitorKey("203.0.113.7"), "203.0.113.7");
  assert.equal(visitorKey("2001:db8:1:2:aaaa::1"), visitorKey("2001:db8:1:2:3:4:5:6"));
  assert.notEqual(visitorKey("2001:db8:1:2::1"), visitorKey("2001:db8:1:3::1"));
  assert.equal(visitorKey("2001:db8::1"), "2001:db8:0:0");
});

test("a model failure gives a plain message", async () => {
  const response = await ask(question, { AI: { run: async () => { throw new Error("secret detail"); } } });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /secret/);
});

test("a used-up daily allowance is explained", async () => {
  const run = async () => { throw new Error("4006: you have used up your daily free allocation of 10,000 neurons"); };
  const response = await ask(question, { AI: { run } });
  assert.equal(response.status, 503);
  assert.match(await response.text(), /tomorrow/);
});

test("answers stream as text, even when events arrive in pieces", async () => {
  const events = 'data: {"choices":[{"delta":{"content":"Hé"}}]}\n\ndata: {"choices":[{"delta":{"reasoning_content":"no"}}]}\n\ndata: {"response":"llo"}\n\ndata: [DONE]\n\n';
  const bytes = new TextEncoder().encode(events);
  const source = new ReadableStream({ start(c) { for (const byte of bytes) c.enqueue(Uint8Array.of(byte)); c.close(); } });
  const text = await new Response(source.pipeThrough(textEvents())).text();
  assert.equal(text, 'data: {"text":"Hé"}\n\ndata: {"text":"llo"}\n\ndata: {"done":true}\n\n');
});
