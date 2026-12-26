# Debojit's assistant

The chat on [debojitbanik.com](https://debojitbanik.com), also at [chat.debojitbanik.com](https://chat.debojitbanik.com). It answers questions about Debojit's work, projects and writing.

## How it works

1. `public/embed.js` draws the chat, as a button on the website or as a full page (`public/index.html`).
2. It sends the conversation to `POST /api/chat` (`src/index.js`), so follow-up questions work.
3. The Worker reads the website's content, builds a prompt from it (`src/prompt.js`) and asks Gemma 4 on Cloudflare Workers AI.
4. The answer streams back as it is written.

### Why there is no vector search

The first version cut the content into chunks and searched them with Cloudflare AI Search. All of the website's text is about 17,000 tokens and the model accepts 256,000, so this version sends all of it with every question. Nothing can be missed by a bad chunk or a bad search. If the content grows past roughly 100,000 tokens, bring search back for the articles and keep the rest in the prompt.

## What it knows

Everything comes from one address, `https://debojitbanik.com/api/chat-knowledge`, which the Worker reads at most once a minute.

| What | How it updates |
|---|---|
| Articles, projects, games, experience, links and facts | Press **Sync chatbot** at debojitbanik.com/admin after changing the website |
| Newest YouTube, Substack and X posts | By themselves, usually within an hour. Sync checks YouTube and Substack right away |

The facts are in `src/content/chatbot-facts.md` in the website's repository. The assistant can repeat anything it knows to anyone, so keep private details out.

`src/knowledge.json` is a backup for when the website can't be reached. `npm run sync` refreshes it from the live website. `GET /api/status` says whether the assistant is using the website's content or the backup, and the website's admin page shows it.

[CONFIGURATION.md](CONFIGURATION.md) lists every setting, where the content comes from and which file to edit.

## Run it

```sh
npm install
npx wrangler login
npm run dev     # http://localhost:8787, uses your Workers AI allowance
npm test
```

## Deploy

Cloudflare deploys every push to `main`. No secrets are needed.

To go back to a version from before the daily count, also add this to its `wrangler.toml`, or Cloudflare refuses the deploy:

```toml
[[migrations]]
tag = "v1"
new_sqlite_classes = ["DailyCount"]

[[migrations]]
tag = "v2"
deleted_classes = ["DailyCount"]
```

## Limits

- 10 questions a minute per visitor and 20 a minute in total, counted in each Cloudflare location (`wrangler.toml`).
- 20 questions a day per visitor (`DAILY_QUESTIONS` in `src/index.js`), so that one person can't use up the day's allowance. A Durable Object counts them by IP address and clears the count when the next day starts being used.
- On the Workers Free plan, Workers AI stops at 10,000 neurons a day, which is roughly 60 questions, shared with the account's other AI apps. The assistant then says to come back tomorrow.
- Questions of up to 1,000 characters. The last 12 messages are sent.
- Only debojitbanik.com, its preview addresses and localhost can call the API from a browser (`allowed` in `src/index.js`).
