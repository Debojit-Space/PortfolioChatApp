/*
 * Copies what the assistant knows from the website's source into src/knowledge/site.json.
 *
 *   npm run sync -- ../personal-portfoli-o
 *
 * Run it after changing projects, games, experience, links or articles on the website, then deploy.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const SITE = "https://debojitbanik.com";
const here = path.dirname(fileURLToPath(import.meta.url));
const website = path.resolve(process.argv[2] ?? path.join(here, "../../personal-portfoli-o"));

const entry = `
  import { createElement } from "react";
  import { renderToStaticMarkup } from "react-dom/server";
  import Experience from "@/components/ExperienceSection";
  export { projects } from "@/content/projects";
  export { games } from "@/content/games";
  export { articles, articlePath } from "@/content/articles";
  export { email, social } from "@/content/social";
  export { videos, substackPosts } from "@/content/latest";
  export const experience = renderToStaticMarkup(createElement(Experience));
`;

const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: path.join(website, "src"), loader: "tsx" },
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  alias: { "@": path.join(website, "src") },
  nodePaths: [path.join(here, "../node_modules")],
  loader: { ".jpg": "empty", ".png": "empty", ".webp": "empty", ".svg": "empty", ".pdf": "empty" },
});
const loaded = { exports: {} };
new Function("module", "exports", "require", outputFiles[0].text)(
  loaded, loaded.exports, (await import("node:module")).createRequire(import.meta.url),
);
const site = loaded.exports;

const absolute = (link) => (link ? new URL(link, SITE).href : undefined);

/** Turns the experience section into plain lines, one per job title or bullet. */
const toText = (html) =>
  html
    .replace(/<a [\s\S]*?<\/a>/g, "")
    .replace(/<li>(?!<p)/g, "\n- ")
    .replace(/<\/(h2|h3|p|div|ul|dt)>/g, (tag) => (tag === "</dt>" ? ": " : "\n"))
    .replace(/<small>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

const knowledge = {
  experience: toText(site.experience),
  projects: site.projects.map(({ date, name, summary, madeWith, live, code, article }) => ({
    date, name, summary, madeWith, live, code, article: absolute(article),
  })),
  games: site.games.map(({ name, about, play }) => ({ name, about: about.join(" "), play })),
  links: { website: SITE, email: site.email, ...site.social },
  videos: site.videos.map(({ title, href, date }) => ({ title, href, date })),
  substackPosts: site.substackPosts.map(({ title, subtitle, href, date }) => ({ title, subtitle, href, date })),
  articles: await Promise.all(
    site.articles.map(async (article) => ({
      title: article.title,
      topic: article.topic,
      date: article.date,
      summary: article.summary,
      url: absolute(site.articlePath(article)),
      text: (await readFile(path.join(website, "src/content", article.category, `${article.file}.md`), "utf8")).trim(),
    })),
  ),
};

await writeFile(path.join(here, "../src/knowledge/site.json"), `${JSON.stringify(knowledge, null, 2)}\n`);
console.log(`Saved ${knowledge.articles.length} articles, ${knowledge.projects.length} projects and ${knowledge.games.length} games.`);
