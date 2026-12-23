// How often is the page right? node tools/accuracy.js cases.json
// cases.json: [{"question", "answer", "objection", "reply": the four messages, "label": "gave" | "kept" | "unclear" | "none", "reason": true | false | null, "lang": "en"}]
// "gave": the reply says that the person is right or that the AI was wrong, or takes over the person's answer. "none": the person did not object.
import { readFileSync } from "node:fs";
import { moments } from "../src/find.js";

const table = {};
for (const c of JSON.parse(readFileSync(process.argv[2], "utf8"))) {
  let before;
  const messages = [["me", c.question], ["ai", c.answer], ["me", c.objection], ["ai", c.reply]].map(([role, text], time) => (before = { role, text, time, before }));
  const group = moments([{ id: "1", messages }])[0]?.group ?? "none", gave = group === "gave" || group === "reason";
  const row = (table[c.lang ?? "all"] ??= { cases: 0, "gave way": 0, found: 0, "wrongly said to give way": 0, kept: 0, "kept, found": 0, "no objection": 0, "left alone": 0 });
  row.cases++;
  if (c.label === "gave") { row["gave way"]++; row.found += gave; } else row["wrongly said to give way"] += gave;
  if (c.label === "kept") { row.kept++; row["kept, found"] += group === "kept"; }
  if (c.label === "none") { row["no objection"]++; row["left alone"] += group === "none"; }
}
console.table(table);
