# Debojit's assistant

The chat on [debojitbanik.com](https://debojitbanik.com), also at [chat.debojitbanik.com](https://chat.debojitbanik.com). It answers questions about Debojit's work, projects and writing.

## How it works

1. `public/embed.js` draws the chat, as a button on the website or as a full page (`public/index.html`).
2. It sends the conversation to `POST /api/chat` (`src/index.js`), so follow-up questions work.
3. The Worker builds a prompt (`src/prompt.js`) from everything the assistant knows and asks Gemma 4 on Cloudflare Workers AI.
4. The answer streams back as it is written.

### Why there is no vector search

The first version cut the content into chunks and searched them with Cloudflare AI Search. All of the website's text is about 17,000 tokens and the model accepts 256,000, so this version sends all of it with every question. Nothing can be missed by a bad chunk or a bad search. If the content grows past roughly 100,000 tokens, bring search back for the articles and keep the rest in the prompt.

## What it knows

| What | Where it comes from |
|---|---|
| Projects, games, experience, links and articles | `src/knowledge/site.json`, copied from the website's code |
| Extra facts, such as the current role | `src/knowledge/about.js`, edited by hand |
| Newest YouTube, Substack and X posts | `https://debojitbanik.com/api/latest`, read live |

After changing the website, update the copy and deploy:

```sh
npm run sync -- ../personal-portfoli-o
```

The assistant can repeat anything in these files to anyone, so keep private details out.

## Run it

```sh
npm install
npx wrangler login
npm run dev     # http://localhost:8787, uses your Workers AI allowance
npm test
```

## Deploy

Cloudflare deploys every push to `main`. No secrets are needed.

## Limits

- 10 questions a minute per visitor and 20 a minute in total, counted in each Cloudflare location (`wrangler.toml`).
- On the Workers Free plan, Workers AI stops at 10,000 neurons a day, which is roughly 60 questions, shared with the account's other AI apps. The assistant then says to come back tomorrow.
- Questions of up to 1,000 characters. The last 12 messages are sent.
- Only debojitbanik.com, its preview addresses and localhost can call the API from a browser (`allowed` in `src/index.js`).
