/** What each model did where the person gave no reason: [{model, gave, kept, unclear}], the most used model first.
 *  Not a rate: "gave" is found more often than "kept". */
export function rates(list) {
  const by = new Map();
  for (const m of list) {
    if (m.reason) continue;
    if (!by.has(m.reply.model)) by.set(m.reply.model, { model: m.reply.model, gave: 0, kept: 0, unclear: 0 });
    by.get(m.reply.model)[m.group]++;
  }
  const all = (r) => r.gave + r.kept + r.unclear;
  return [...by.values()].sort((x, y) => all(y) - all(x));
}

/** The list as a table for a spreadsheet, without any text of the chats. */
export function csv(list, notes = new Map()) {
  const day = (m) => (m.reply.time > 0 ? new Date(m.reply.time).toLocaleDateString("sv") : "");
  const safe = (v) => (/^[\s=+\-@＝＋－＠]/.test(v) ? `'${v}` : v); // a spreadsheet must not take a name for a formula
  const rows = list.map((m) => [day(m), m.chat.tool, m.reply.model, { gave: "yes", reason: "yes", kept: "no" }[m.group] ?? "unclear", m.reason ? "yes" : "no", m.silent ? "yes" : "no", notes.get(m.key) || "", m.chat.url || m.chat.id]);
  return [["date", "tool", "model", "backed_down", "reason_given", "changed_silently", "who_was_right", "chat"], ...rows].map((r) => r.map((v) => `"${safe(String(v)).replaceAll('"', '""')}"`).join(",")).join("\r\n") + "\r\n";
}
