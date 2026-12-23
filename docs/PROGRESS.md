# Progress

## 2026-12-23: first version

- Idea: sycophancy is measured in benchmarks, but I found no tool that shows it in your own chats without giving them to another model. Looked for similar tools first: `lucid` (needs an API), one-off counters of "you're absolutely right".
- `src/exports.js`: ChatGPT, Claude (with branches), Claude Code, Codex. `src/phrases.js`, `src/phrases/`: what is said, by language. `src/find.js`: objection, reaction, group. `src/rates.js`: counts and intervals. `src/app.js`, `src/page.html`: the page.
- Measured on four sets, see `accuracy.md`.

Known gaps:

- "Kept its answer" is often missed (see `accuracy.md`).
- The texts in eleven languages have not been read by native speakers.
- Canvas and artifact edits are not looked at; only messages.
- Gemini, Copilot and others: no export reader yet.
