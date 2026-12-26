/*
 * The chat on debojitbanik.com.
 *   <script src="https://chat.debojitbanik.com/embed.js" async></script>   adds a chat button
 *   <script src="/embed.js" data-page></script>                            fills the page (index.html)
 */
(() => {
  if (window.ChatbotEmbedded) return;
  window.ChatbotEmbedded = true;

  const script = document.currentScript;
  const page = script.hasAttribute("data-page");
  const api = new URL("/api/chat", script.src).href;
  const STORE = "debojit-chat";
  const WELCOME = "Hi! I know Debojit's work, projects and writing. What would you like to know?";
  const IDEAS = ["What has Debojit built?", "What's his experience with AI agents?", "What does he write about?"];

  const css = `
    :host { color-scheme: light dark; --bg: light-dark(#fff, #1b1c1c); --ink: light-dark(#141414, #f0f0ee);
      --soft: light-dark(#575957, #b4b6b3); --mist: light-dark(#e3e4e2, #2a2c2b); --line: light-dark(#c9cbc8, #454846); --orange: #ff7a1a }
    * { box-sizing: border-box }
    button, textarea { font: inherit; color: inherit }
    button { cursor: pointer }
    :focus-visible { outline: 3px solid var(--ink); outline-offset: 2px }
    [hidden] { display: none !important }
    .chat { font: 16px/1.5 "Anek Latin", system-ui, sans-serif; color: var(--ink) }
    .open { position: fixed; right: 20px; bottom: 20px; z-index: 10000; width: 60px; height: 60px; border: 0; border-radius: 50%;
      background: var(--orange); color: #141414; display: grid; place-items: center }
    .open:hover { background: #141414; color: #fff }
    .panel { display: flex; flex-direction: column; background: var(--bg); overflow: hidden }
    .bubble .panel { position: fixed; right: 20px; bottom: 92px; z-index: 10000; width: min(400px, calc(100vw - 40px));
      height: min(620px, calc(100dvh - 112px)); border: 1px solid var(--line); border-radius: 6px }
    .page .panel { height: 100dvh; max-width: 760px; margin: auto }
    header { display: flex; align-items: center; gap: 8px; padding: 10px 10px 10px 18px; background: #141414; color: #fff }
    header h2 { margin: 0 auto 0 0; font-size: 18px; font-weight: 600; font-stretch: 118%; line-height: 1.2 }
    header button { border: 0; background: none; min-width: 44px; min-height: 44px; display: grid; place-items: center; padding: 0 8px; border-radius: 99px; font-size: 15px }
    header button:hover { color: var(--orange) }
    header :focus-visible { outline-color: #fff }
    .log { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 18px; display: flex; flex-direction: column; gap: 14px }
    .msg { max-width: 88%; overflow-wrap: anywhere }
    .user { align-self: flex-end; background: var(--mist); padding: 8px 14px; border-radius: 6px; white-space: pre-wrap }
    .bot > :first-child { margin-top: 0 } .bot > :last-child { margin-bottom: 0 }
    .bot p, .bot ul, .bot ol { margin: 0 0 10px } .bot ul, .bot ol { padding-left: 20px } .bot li { margin-bottom: 6px }
    .bot li::marker { color: var(--orange) }
    .bot a { color: inherit; text-decoration-color: var(--orange); text-decoration-thickness: 2px; text-underline-offset: .2em }
    .bot a:hover { color: var(--orange) }
    .bot code { background: var(--mist); padding: 1px 5px; border-radius: 4px; font-size: 14px }
    .wait { display: flex; gap: 5px; padding: 8px 0 }
    .wait i { width: 8px; height: 8px; border-radius: 50%; background: var(--orange); animation: blink 1.2s infinite }
    .wait i:nth-child(2) { animation-delay: .2s } .wait i:nth-child(3) { animation-delay: .4s }
    @keyframes blink { 50% { opacity: .25 } }
    @media (prefers-reduced-motion: reduce) { .wait i { animation: none } }
    .ideas { display: flex; flex-direction: column; align-items: flex-start; gap: 8px }
    .ideas button, .retry { min-height: 44px; padding: 4px 18px; border: 1.5px solid var(--line); border-radius: 99px; background: none; text-align: left }
    .ideas button:hover, .retry:hover { border-color: var(--orange) }
    form { display: flex; align-items: flex-end; gap: 8px; padding: 12px; border-top: 1px solid var(--line) }
    textarea { flex: 1; min-height: 46px; max-height: 140px; padding: 10px 14px; resize: none; border: 1.5px solid var(--line); border-radius: 6px; background: var(--bg); field-sizing: content }
    textarea::placeholder { color: var(--soft); opacity: 1 }
    form button { min-height: 46px; padding: 4px 20px; border: 0; border-radius: 99px; background: var(--orange); color: #141414; font-weight: 600 }
    form button:hover:not(:disabled) { background: #141414; color: #fff }
    form button:disabled { background: var(--mist); color: var(--soft); cursor: default }
    .note { margin: 0; padding: 0 14px 10px; color: var(--soft); font-size: 14px }
    @media (max-width: 480px) {
      .bubble .panel { inset: 0; width: auto; height: 100dvh; border: 0; border-radius: 0 }
      .bubble:has(.panel:not([hidden])) .open { display: none }
    }
  `;

  /* ---- Markdown: builds elements, never HTML strings, so nothing in an answer can run ---- */

  const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((\S+?)\)|(https:\/\/[^\s<>()]+[^\s<>().,;:!?'"*])|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])/g;

  const anchor = (address, children) => {
    let url;
    try { url = new URL(address); } catch { return null; }
    if (url.protocol !== "https:" && url.protocol !== "mailto:") return null;
    const a = document.createElement("a");
    a.href = url.href;
    if (url.protocol === "https:") { a.target = "_blank"; a.rel = "noopener"; }
    a.append(children);
    return a;
  };

  const inline = (text) => {
    const out = document.createDocumentFragment();
    let from = 0;
    for (const match of text.matchAll(INLINE)) {
      const [all, bold, code, label, address, bare, email, italic] = match;
      out.append(text.slice(from, match.index));
      from = match.index + all.length;
      if (code) out.append(Object.assign(document.createElement("code"), { textContent: code }));
      else if (address) out.append(anchor(address, inline(label)) ?? label);
      else if (bare) out.append(anchor(bare, bare) ?? bare);
      else if (email) out.append(anchor(`mailto:${email}`, email));
      else {
        const element = document.createElement(bold ? "strong" : "em");
        element.append(inline(bold ?? italic));
        out.append(element);
      }
    }
    out.append(text.slice(from));
    return out;
  };

  const markdown = (text) => {
    const out = document.createDocumentFragment();
    let list = null;
    let paragraph = null;
    for (const line of text.split("\n")) {
      const item = line.match(/^\s*(?:[-*•]|(\d+)[.)])\s+(.*)/);
      if (item) {
        const tag = item[1] ? "OL" : "UL";
        if (list?.tagName !== tag) {
          list = document.createElement(tag);
          if (item[1]) list.start = Number(item[1]);
          out.append(list);
        }
        const li = document.createElement("li");
        li.append(inline(item[2]));
        list.append(li);
        paragraph = null;
      } else if (!line.trim()) {
        paragraph = null;
      } else {
        list = null;
        if (paragraph) paragraph.append(document.createElement("br"));
        else out.append((paragraph = document.createElement("p")));
        paragraph.append(inline(line.replace(/^#+\s+(.*)/, "**$1**")));
      }
    }
    return out;
  };

  /* ---- Conversation, kept until the tab closes ---- */

  let messages = [];
  try { messages = JSON.parse(sessionStorage.getItem(STORE)) ?? []; } catch { /* storage is off */ }
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(messages)); } catch { /* storage is off */ } };

  let asking = null;

  const host = document.createElement("div");
  host.id = "chatbot-widget";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>${css}</style>
    <div class="chat ${page ? "page" : "bubble"}">
      <section class="panel" id="panel" aria-label="Chat with Debojit's assistant" ${page ? "" : "hidden"}>
        <header>
          <h2>Debojit's assistant</h2>
          <button type="button" class="new" hidden>New chat</button>
          <button type="button" class="close" aria-label="Close chat" ${page ? "hidden" : ""}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>
          </button>
        </header>
        <div class="log" role="log" aria-live="polite" tabindex="0" aria-label="Messages"></div>
        <form>
          <textarea rows="1" maxlength="1000" placeholder="Ask about Debojit" aria-label="Your question" enterkeyhint="send"></textarea>
          <button>Send</button>
        </form>
        <p class="note">AI answers can be wrong. Email Debojit to check anything important.</p>
      </section>
      <button type="button" class="open" aria-label="Chat with Debojit's assistant" aria-controls="panel" aria-expanded="false" ${page ? "hidden" : ""}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/></svg>
      </button>
    </div>`;

  const $ = (selector) => root.querySelector(selector);
  const panel = $(".panel"), log = $(".log"), form = $("form"), input = $("textarea"), send = $("form button"), open = $(".open"), fresh = $(".new");

  const add = (role, content) => {
    const div = document.createElement("div");
    div.className = `msg ${role === "user" ? "user" : "bot"}`;
    div.append(role === "user" ? content : markdown(content));
    log.append(div);
    return div;
  };
  const toEnd = () => { log.scrollTop = log.scrollHeight; };

  const render = () => {
    log.replaceChildren();
    add("assistant", WELCOME);
    for (const { role, content } of messages) add(role, content);
    fresh.hidden = !messages.length;
    if (!messages.length) {
      const ideas = document.createElement("div");
      ideas.className = "ideas";
      for (const idea of IDEAS) {
        const button = Object.assign(document.createElement("button"), { type: "button", textContent: idea });
        button.addEventListener("click", () => ask(idea));
        ideas.append(button);
      }
      log.append(ideas);
    }
    toEnd();
  };

  /** Reads the answer as it is written and calls onText with all of it so far. */
  const readAnswer = async (response, onText) => {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "", answer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) throw new Error("The answer stopped early.");
      buffer += value;
      const events = buffer.split("\n\n");
      buffer = events.pop();
      for (const event of events) {
        const data = JSON.parse(event.slice(5));
        if (data.done) return answer;
        onText((answer += data.text));
      }
    }
  };

  const ask = async (question) => {
    if (asking) return;
    const control = (asking = new AbortController());
    messages.push({ role: "user", content: question });
    render();
    send.disabled = true;
    const reply = add("assistant", "");
    reply.innerHTML = '<div class="wait" role="status" aria-label="Writing an answer"><i></i><i></i><i></i></div>';
    log.setAttribute("aria-busy", "true");
    toEnd();
    try {
      const response = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages.slice(-11) }),
        signal: control.signal,
      });
      if (!response.ok) throw Object.assign(new Error(), { shown: (await response.json().catch(() => ({}))).error });
      const answer = await readAnswer(response, (text) => {
        const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        reply.replaceChildren(markdown(text));
        if (atEnd) toEnd();
      });
      if (!answer) throw new Error("The answer was empty.");
      messages.push({ role: "assistant", content: answer });
      save();
    } catch (error) {
      if (control.signal.aborted) return;
      messages.pop();
      reply.replaceChildren(markdown(error.shown ?? "I couldn't answer that just now. Please try again in a moment."));
      const retry = Object.assign(document.createElement("button"), { type: "button", className: "retry", textContent: "Try again" });
      retry.addEventListener("click", () => ask(question));
      reply.append(retry);
      toEnd();
    } finally {
      if (asking === control) {
        asking = null;
        send.disabled = false;
        log.setAttribute("aria-busy", "false");
      }
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || asking) return;
    input.value = "";
    ask(question);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  fresh.addEventListener("click", () => {
    asking?.abort();
    asking = null;
    send.disabled = false;
    messages = [];
    save();
    render();
    input.focus();
  });

  const show = (visible) => {
    panel.hidden = !visible;
    open.setAttribute("aria-expanded", String(visible));
    if (visible) { toEnd(); input.focus(); } else open.focus();
  };
  open.addEventListener("click", () => show(panel.hidden));
  $(".close").addEventListener("click", () => show(false));
  if (!page) root.addEventListener("keydown", (event) => { if (event.key === "Escape") show(false); });

  const start = () => { document.body.append(host); render(); if (page) input.focus(); };
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
