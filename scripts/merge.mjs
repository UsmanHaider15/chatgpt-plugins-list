// Merges collected/<category>.tsv files (from scripts/collect.js) into data/plugins.json.
// Each line: id <TAB> name <TAB> description, in the order the directory showed them.
import { readFile, readdir, writeFile } from "node:fs/promises";

const dir = new URL("../collected/", import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith(".tsv"));
if (!files.length) throw new Error("no collected/*.tsv files: run scripts/collect.js first");

const byId = new Map();
for (const f of files) {
  const slug = f.replace(/\.tsv$/, "");
  const lines = (await readFile(new URL(f, dir), "utf8")).split("\n").filter(Boolean);
  lines.forEach((line, pos) => {
    const [id, name, description] = line.split("\t");
    if (!byId.has(id)) byId.set(id, { id, name, description, categories: {} });
    byId.get(id).categories[slug] = pos;
  });
}
// Drop the directory's own placeholder test entries.
const plugins = [...byId.values()].filter((p) => p.description !== "Synthetic draft description").sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
const fetched = new Date().toISOString().slice(0, 10);
await writeFile(
  new URL("../data/plugins.json", import.meta.url),
  JSON.stringify({ source: "https://chatgpt.com/plugins (each category page, scrolled to the end, signed in)", fetched, note: "categories maps each category slug to the plugin's position on that category's page (0 = first)", plugins }, null, 0) + "\n"
);
console.log(`wrote ${plugins.length} plugins from ${files.length} categories (${fetched})`);
