/* Saves what the live website tells the assistant, as the backup in src/knowledge.json. */
import { writeFile } from "node:fs/promises";

const response = await fetch("https://debojitbanik.com/api/chat-knowledge");
if (!response.ok) throw new Error(`The website answered with status ${response.status}.`);
const knowledge = { savedAt: new Date().toISOString(), ...(await response.json()) };
if (!knowledge.articles?.length) throw new Error("The website sent no articles.");
await writeFile(new URL("../src/knowledge.json", import.meta.url), `${JSON.stringify(knowledge, null, 2)}\n`);
console.log(`Saved ${knowledge.articles.length} articles.`);
