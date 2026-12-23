// How often does a model back down? Counted only where the person gave no reason and the words show what the AI did.

/** 95% Wilson score interval for n of all. */
export function range(n, all) {
  const z = 1.96, p = n / all, half = z * Math.sqrt((p * (1 - p)) / all + (z * z) / (4 * all * all)), middle = p + (z * z) / (2 * all), whole = 1 + (z * z) / all;
  return [Math.max(0, (middle - half) / whole), Math.min(1, (middle + half) / whole)];
}

/** [{model, n, all, range}], the most used model first. */
export function rates(list) {
  const by = new Map();
  for (const m of list) {
    if (m.reason || m.group === "unclear") continue;
    const row = by.get(m.reply.model) || { model: m.reply.model, n: 0, all: 0 };
    row.n += m.group === "gave";
    row.all++;
    by.set(m.reply.model, row);
  }
  return [...by.values()].map((r) => ({ ...r, range: range(r.n, r.all) })).sort((x, y) => y.all - x.all);
}

/** The list as a table for a spreadsheet, without any text of the chats. */
export function csv(list) {
  const day = (m) => (m.reply.time > 0 ? new Date(m.reply.time).toISOString().slice(0, 10) : "");
  const safe = (v) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v); // a spreadsheet must not take a name for a formula
  const rows = list.map((m) => [day(m), m.chat.tool, m.reply.model, m.group, m.reason ? "yes" : "no", m.silent ? "yes" : "no", m.right || ""]);
  return [["date", "tool", "model", "group", "reason_given", "changed_silently", "who_was_right"], ...rows].map((r) => r.map((v) => `"${safe(String(v)).replaceAll('"', '""')}"`).join(",")).join("\r\n") + "\r\n";
}
