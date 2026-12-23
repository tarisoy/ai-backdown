# Progress

## 2026-12-23: first version

- Idea: sycophancy is measured in benchmarks, but I found no tool that shows it in your own chats without giving them to another model. Looked for similar tools first: `lucid` (needs an API), one-off counters of "you're absolutely right".
- `src/exports.js`: ChatGPT, Claude (with branches), Claude Code, Codex. `src/phrases.js`, `src/phrases/`: what is said, by language. `src/find.js`: objection, reaction, group. `src/rates.js`: counts and the table to save. `src/app.js`, `src/page.html`: the page.
- Measured, see `accuracy.md`.
- Two AI agents tried the first draft, one as a new user, one with broken and hostile files. What they found is repaired: "I don't think you're right" was taken for giving way, one odd chat made a whole export fail, long runs of one sign froze the page, a rate by model that favoured "backed down" (now plain counts).

Known gaps:

- Phrases can only find what is said in a usual way. A small model that runs in the browser could find more, but would make the page at least a hundred times larger.
- An export of 80 MB freezes the page for some seconds while it is read, and a single file of more than about 500 MB cannot be read.
- A folder can be dropped on the online page only; Chrome does not allow it for a page that was opened from the disk.
- The texts in eleven languages have not been read by native speakers.
- Canvas and artifact edits are not looked at; only messages.
- Gemini, Copilot and others: no export reader yet.
