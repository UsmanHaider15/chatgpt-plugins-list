# Contributing

Thanks for helping keep this list accurate.

- **A plugin is missing, renamed or gone:** open an issue with its link. The full index is generated from the official directory, so a fix usually means a refresh rather than a hand edit.
- **Suggest a pick for _Start here_:** open a pull request that edits data/picks.json (id from the plugin's chatgpt.com/plugins/<id> URL). Say what job it does and who it suits, in plain words. Picks are for tools people use every day; paid placements are not accepted.
- **Don't edit README.md, categories/ or a-z/ by hand.** They are rebuilt by `node scripts/build.mjs`.
- **Refresh everything:** scripts/collect.js per category, then node scripts/merge.mjs && node scripts/build.mjs (Node 18+, no dependencies).

Every entry should say what the listing itself says. No marketing claims, no affiliate links.
