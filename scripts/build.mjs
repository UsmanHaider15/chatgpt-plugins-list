// Builds README.md and categories/*.md from data/plugins.json and data/picks.json.
// Usage: node scripts/build.mjs   (Node 18+, no dependencies)
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const { fetched, plugins } = await read("data/plugins.json");
const picks = await read("data/picks.json");

const UTM = "utm_source=github&utm_medium=list&utm_campaign=chatgpt-plugins-list";
const BLOG = (path) => `https://sitelas.com/blog/${path}?${UTM}`;
const page = (id) => `https://chatgpt.com/plugins/${id}`;
const clean = (s) => (s || "").replace(/\s+/g, " ").replace(/\|/g, "/").trim();
const esc = (s) => clean(s).replace(/([\[\]*<>`])/g, "\\$1");
const fmtDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const byId = new Map(plugins.map((p) => [p.id, p]));
const PAGE_SIZE = 1000;
const num = (n) => n.toLocaleString("en-US");

// The directory's own category names.
const NAMES = {
  featured: "Featured",
  "new-and-noteworthy": "New & Noteworthy",
  "small-business": "Small Business",
  "real-estate": "Real Estate",
  productivity: "Productivity",
  communication: "Communication",
  creativity: "Creativity",
  "developer-tools": "Developer Tools",
  healthcare: "Healthcare",
  finance: "Finance",
  travel: "Travel",
  entertainment: "Entertainment",
  "education-and-research": "Education & Research",
  sales: "Sales",
  "business-and-operations": "Business & Operations",
  "data-and-analytics": "Data & Analytics",
  "scientific-research": "Scientific Research",
  security: "Security",
  other: "Other",
};
const catName = (slug) => NAMES[slug] || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const line = (p) => `- **[${esc(p.name)}](${page(p.id)})** — ${esc(p.description)}`;

// Categories, each in the order its directory page shows.
const cats = new Map();
for (const p of plugins) for (const [slug, pos] of Object.entries(p.categories)) {
  if (!cats.has(slug)) cats.set(slug, []);
  cats.get(slug).push([pos, p]);
}
const SHOWCASE = ["featured", "new-and-noteworthy"];
const showcase = Object.fromEntries(SHOWCASE.map((slug) => [slug, (cats.get(slug) || []).sort((a, b) => a[0] - b[0]).map(([, p]) => p)]));
for (const slug of SHOWCASE) cats.delete(slug);
const catList = [...cats.entries()]
  .map(([slug, list]) => [slug, list.sort((a, b) => a[0] - b[0]).map(([, p]) => p)])
  .sort((a, b) => b[1].length - a[1].length);

await rm(new URL("categories/", root), { recursive: true, force: true });
await mkdir(new URL("categories/", root), { recursive: true });
const firstFile = {};
for (const [slug, list] of catList) {
  const pages = Math.ceil(list.length / PAGE_SIZE);
  const file = (n) => (n === 1 ? `${slug}.md` : `${slug}-${n}.md`);
  firstFile[slug] = file(1);
  for (let n = 1; n <= pages; n++) {
    const chunk = list.slice((n - 1) * PAGE_SIZE, n * PAGE_SIZE);
    const from = (n - 1) * PAGE_SIZE + 1;
    const nav = pages > 1
      ? "Pages: " + Array.from({ length: pages }, (_, i) => (i + 1 === n ? `**${i + 1}**` : `[${i + 1}](${file(i + 1)})`)).join(" · ")
      : "";
    const md = [
      `# ${catName(slug)} plugins for ChatGPT${pages > 1 ? ` (${from}–${from + chunk.length - 1})` : ""}`,
      "",
      `${list.length.toLocaleString("en-US")} plugins in the **${catName(slug)}** section of ChatGPT's plugin directory, in the order the directory shows them. Descriptions are each listing's own one-liner. Snapshot: ${fmtDate(fetched)}.`,
      "",
      `[← All categories](../README.md#browse-by-category)${nav ? " · " + nav : ""}`,
      "",
      ...chunk.map(line),
      "",
      ...(nav ? [nav, ""] : []),
    ].join("\n");
    await writeFile(new URL(`categories/${file(n)}`, root), md);
  }
}

// A–Z: one file per first letter, so a name can be found with Ctrl+F.
const letterOf = (name) => { const c = name.trim().charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : /[0-9]/.test(c) ? "0-9" : "other"; };
const letters = new Map();
for (const p of [...plugins].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }))) {
  const L = letterOf(p.name);
  if (!letters.has(L)) letters.set(L, []);
  letters.get(L).push(p);
}
const letterKeys = [...letters.keys()].sort((a, b) => (a === "other") - (b === "other") || (a === "0-9" ? -1 : b === "0-9" ? 1 : a.localeCompare(b)));
await rm(new URL("a-z/", root), { recursive: true, force: true });
await mkdir(new URL("a-z/", root), { recursive: true });
// Big letters split into parts so each file stays well under GitHub's rendering limit.
const AZ_PART = 1200;
const azFiles = [];
for (const L of letterKeys) {
  const list = letters.get(L);
  const parts = Math.ceil(list.length / AZ_PART);
  for (let n = 1; n <= parts; n++) azFiles.push({ L, n, parts, file: `${L.toLowerCase()}${parts > 1 ? `-${n}` : ""}.md`, list: list.slice((n - 1) * AZ_PART, n * AZ_PART) });
}
const azLabel = (f) => `${f.L === "other" ? "Other" : f.L}${f.parts > 1 ? ` (${f.n})` : ""}`;
const azLinks = (prefix) => azFiles.map((f) => `[${azLabel(f)}](${prefix}${f.file})`).join(" · ");
for (const f of azFiles) {
  await writeFile(new URL(`a-z/${f.file}`, root), [
    `# ChatGPT plugins: ${f.L === "other" ? "names in other scripts" : f.L}${f.parts > 1 ? `, part ${f.n} of ${f.parts}` : ""}`,
    "",
    `${num(f.list.length)} entries, A to Z. Snapshot: ${fmtDate(fetched)}.`,
    "",
    `[← README](../README.md) · ${azLinks("")}`,
    "",
    ...f.list.map((e) => line(e)),
    "",
  ].join("\n"));
}

// Start here.
const pickCount = picks.groups.reduce((n, g) => n + g.items.length, 0);
const startHere = picks.groups.flatMap((g) => [
  `### ${g.title}`,
  "",
  ...g.items.map((it) => {
    const p = byId.get(it.id);
    if (!p) throw new Error(`pick ${it.id} is no longer in the directory: remove or replace it in data/picks.json`);
    return `- **[${clean(p.name)}](${page(p.id)})** · by ${it.maker} — ${it.note}${it.more ? ` [More](${it.more})` : ""}`;
  }),
  "",
]);

const total = plugins.length;
const readme = [
  "# ChatGPT Plugins List",
  "",
  `Every plugin in ChatGPT's plugin directory, **${num(total)}** of them: by the directory's own sections, its Featured and New picks, and A to Z, plus ${pickCount} hand-picked to start with. Snapshot: **${fmtDate(fetched)}**.`,
  "",
  "ChatGPT's directory lives inside the ChatGPT app, so this is a plain-text copy you can search with Ctrl+F. New to plugins? [The best ChatGPT plugins](" + BLOG("best-chatgpt-plugins") + ") explains them, with screenshots.",
  "",
  "## Contents",
  "",
  `- [Start here: ${pickCount} picks by job](#start-here)`,
  "- [Featured and new](#featured-and-new)",
  "- [Browse by category](#browse-by-category)",
  "- [Find a plugin by name (A–Z)](#find-a-plugin-by-name)",
  "- [Plugins, apps and the old 2023 plugins](#plugins-apps-and-the-old-2023-plugins)",
  "- [How to add a plugin](#how-to-add-a-plugin)",
  "- [Stay in control](#stay-in-control)",
  "- [About this list](#about-this-list)",
  "",
  "## Start here",
  "",
  `${pickCount} plugins grouped by the job they do. Notes come from opening each listing for [the best ChatGPT plugins](${BLOG("best-chatgpt-plugins")}) (${fmtDate(picks.checked)}); names and links are today's.`,
  "",
  ...startHere,
  "## Featured and new",
  "",
  `What ChatGPT's directory puts on its front page. **Featured** (${showcase.featured.length}):`,
  "",
  showcase.featured.map((p) => `[${esc(p.name)}](${page(p.id)})`).join(" · "),
  "",
  `**New & Noteworthy** (${showcase["new-and-noteworthy"].length}):`,
  "",
  ...showcase["new-and-noteworthy"].map(line),
  "",
  "## Browse by category",
  "",
  "The directory's own sections, largest first. A plugin can sit in more than one. Each file keeps the order the directory shows, so the first entries are the ones ChatGPT puts first.",
  "",
  "| Category | Plugins |",
  "| --- | ---: |",
  ...catList.map(([slug, list]) => `| [${catName(slug)}](categories/${firstFile[slug]}) | ${list.length.toLocaleString("en-US")} |`),
  "",
  "## Find a plugin by name",
  "",
  "Every plugin, A to Z: " + azLinks("a-z/"),
  "",
  "## Plugins, apps and the old 2023 plugins",
  "",
  "- **App:** connects ChatGPT to one outside service, such as Gmail or Slack.",
  "- **Plugin:** what the directory lists today. It can bundle one or more apps with skills, which are reusable instructions for a task.",
  "- **The 2023 plugins** were a different, earlier beta. It stopped taking new installs on 19 March 2024; lists of those are out of date.",
  "",
  "## How to add a plugin",
  "",
  "1. Open **Plugins** in ChatGPT's sidebar, on the web, desktop or phone.",
  "2. Pick a plugin and read its listing: who made it, what it does, which apps it connects.",
  "3. Select **Install plugin**. If it needs your account, sign in to that service and allow access.",
  "",
  "ChatGPT then uses an installed plugin when it fits your request, or you can type **@** and its name. Whether you can install a given plugin depends on your plan, workspace, role and region, so check its listing. Building a site this way: [how to build a website with ChatGPT](" + BLOG("how-to-build-a-website-with-chatgpt") + ").",
  "",
  "## Stay in control",
  "",
  "- **Read before it acts.** Check what ChatGPT is about to send or change before you confirm.",
  "- **Check who made it.** Every listing names its maker. Install plugins from makers you trust.",
  "- **Know what it sees.** A connected plugin may receive relevant parts of your chats to do its job; several listings say so.",
  "",
  "## About this list",
  "",
  `- **Source:** every category page of \`chatgpt.com/plugins\`, scrolled to the end while signed in, on ${fmtDate(fetched)}. Names and one-liners are the listings' own words. The directory loads as you scroll, so a few plugins may be missing; tell me if you spot one.`,
  "- **Links** open the listing in ChatGPT (you may need to sign in).",
  "- **Refresh:** see [scripts/collect.js](scripts/collect.js): run it in your browser's console on a category page, then `node scripts/merge.mjs` and `node scripts/build.mjs`.",
  "- **Spotted something wrong or missing?** Open an issue or a pull request. Edit `data/picks.json` for the hand-picked section; the rest is generated.",
  "- Using Claude too? The same idea for its marketplace: [claude-connectors-list](https://github.com/UsmanHaider15/claude-connectors-list).",
  "- Giving an agent its own inbox, phone number, browser or wallet? [tools-for-ai-agents](https://github.com/UsmanHaider15/tools-for-ai-agents) picks the connectors and plugins built for that.",
  "",
  "Not affiliated with OpenAI. ChatGPT is a trademark of OpenAI. List content: [CC0 1.0](LICENSE).",
  "",
].join("\n");

await writeFile(new URL("README.md", root), readme);
console.log(`README.md: ${total} plugins, ${catList.length} categories`);
