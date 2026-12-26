# Chatbot configuration

What the chatbot is set to, where its content comes from, and which file to edit to change something. Two repositories are involved:

- **Chatbot:** `Debojit-Space/PortfolioChatApp`
- **Website:** `Debojit-Space/personal-portfoli-o`

A push to `main` in either one goes live by itself.

## Model

| Setting | Now | Where to change it (chatbot) |
|---|---|---|
| Model | Gemma 4 26B, on Cloudflare Workers AI | `MODEL` in `src/index.js` |
| Longest answer | 900 tokens, roughly 650 words | `max_tokens` in `src/index.js` |
| Randomness | 0.4 (lower is more predictable) | `temperature` in `src/index.js` |
| Thinking before answering | Off, which is faster and cheaper | `enable_thinking` in `src/index.js` |
| Tone and rules | Friendly, short, only what it knows, no stock advice | `rules` in `src/prompt.js` |
| Chunking and vector search | None. All the content goes with every question | `src/prompt.js` |

## Limits

| Limit | Now | Where to change it (chatbot) |
|---|---|---|
| Questions a day, per visitor | 20 | `DAILY_QUESTIONS` in `src/index.js` |
| Questions a minute, per visitor | 10 | `VISITOR_LIMIT` in `wrangler.toml` |
| Questions a minute, all visitors | 20 in each Cloudflare location | `TOTAL_LIMIT` in `wrangler.toml` |
| Length of a question | 1,000 characters | `MAX_QUESTION` in `src/index.js` and `maxlength` in `public/embed.js` |
| Conversation it remembers | Last 12 messages | `MAX_TURNS` in `src/index.js` and `slice(-11)` in `public/embed.js` |
| Websites that can use it | debojitbanik.com, its previews and local testing | `allowed` in `src/index.js` |

Visitors are counted by internet address, so people on one office or home network share a limit.

## Cost

- Cloudflare's free plan gives 10,000 neurons a day, shared with the account's other AI apps.
- One question uses about 160 neurons (an estimate), so that is about 60 questions a day.
- The allowance and the daily limit both reset at 5:30 AM India time.
- When it runs out, the chatbot asks people to come back tomorrow. There is no bill.

## Content

| What the chatbot knows | Where it lives (website) | How it reaches the chatbot |
|---|---|---|
| Articles | `src/content/articles.ts` and the `.md` files in the folders beside it | Sync |
| Projects | `src/content/projects.ts` | Sync |
| Games | `src/content/games.ts` | Sync |
| Experience | `src/components/ExperienceSection.tsx` | Sync |
| Email and social links | `src/content/social.ts` | Sync |
| Extra facts about Debojit | `src/content/chatbot-facts.md` | Sync |
| Newest 5 YouTube videos and 5 Substack posts | YouTube and Substack | By itself, usually within an hour. Sync checks right away |
| X posts on the homepage | The admin page | By itself, within a few minutes |

The chatbot can repeat any of this to anyone, so keep private details out.

## Sync

1. Change the website and push to `main`.
2. Cloudflare builds the website. The build collects the content above into one file, `chat-knowledge.json`.
3. When the build is finished, open debojitbanik.com/admin and press **Sync chatbot**.
4. Sync saves a copy of that file in Cloudflare KV, replacing the old copy.
5. The chatbot uses the new copy within about two minutes.

Without step 3, the chatbot keeps using the old copy.

| Part | File (website) |
|---|---|
| Collects the content during the build | `scripts/chat-knowledge.ts` |
| The Sync section on the admin page | `src/components/ChatSync.tsx` |
| Saves the copy when Sync is pressed | `functions/admin/api/chat-sync.ts` |
| Checks that you are signed in | `functions/admin/_middleware.ts` |
| Gives the copy to the chatbot | `functions/api/chat-knowledge.ts` |

## Storage

| What | Where |
|---|---|
| The synced copy | Cloudflare KV, namespace `site-post`, entry `chat-knowledge` |
| X posts, their pictures, and the last YouTube and Substack lists | The same namespace |
| Today's question counts | A Durable Object called `DailyCount`, in the chatbot |

## Backup

`src/knowledge.json` in the chatbot repository is used only when the chatbot can't read the website. The admin page shows a red warning when that happens. Sync doesn't update this file: run `npm run sync` in the chatbot repository and push.

## Look and wording

| What | Where (chatbot) |
|---|---|
| Welcome message | `WELCOME` in `public/embed.js` |
| The three starter questions | `IDEAS` in `public/embed.js` |
| Colors and layout | `css` in `public/embed.js` |
