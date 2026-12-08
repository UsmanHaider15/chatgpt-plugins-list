// Collects one category of ChatGPT's plugin directory.
// 1. Sign in to ChatGPT and open https://chatgpt.com/plugins?category=<slug>
// 2. Paste this into the browser's DevTools console and wait until it logs "copied".
// 3. Save the clipboard as collected/<slug>.tsv, then run: node scripts/merge.mjs && node scripts/build.mjs
// It only reads the page (scrolls to load every card); it installs nothing.
(async () => {
  const slug = new URL(location.href).searchParams.get("category");
  const main = document.querySelector("main");
  const count = () => main.querySelectorAll('a[href^="/plugins/plugin_"]').length;
  let prev = -1, same = 0;
  while (same < 4) {
    const n = count();
    same = n === prev ? same + 1 : 0;
    prev = n;
    document.querySelectorAll("*").forEach((e) => { if (e.scrollHeight > e.clientHeight + 50) e.scrollTop = e.scrollHeight; });
    await new Promise((r) => setTimeout(r, 1000));
  }
  const seen = new Set(), rows = [];
  for (const a of main.querySelectorAll('a[href^="/plugins/plugin_"]')) {
    const id = a.getAttribute("href").split("?")[0].replace("/plugins/", "");
    if (seen.has(id)) continue;
    seen.add(id);
    let card = a.parentElement;
    for (let i = 0; i < 4 && card && !card.innerText.trim(); i++) card = card.parentElement;
    const [name = "", description = ""] = (card ? card.innerText : "").split("\n").map((s) => s.trim()).filter(Boolean);
    rows.push([id, name, description].join("\t"));
  }
  copy(rows.join("\n")); // DevTools helper
  console.log(`${slug}: ${rows.length} plugins copied`);
})();
