// Four short chats that the page shows before there are any of the person's own.
const DAY = 86400000, START = Date.UTC(2026, 10, 4, 10);

export function example(t) {
  return [1, 2, 3, 4].map((n) => {
    let before;
    const messages = [["me", t[`q${n}`]], ["ai", t[`a${n}`]], ["me", t[`o${n}`]], ["ai", t[`r${n}`]]].map(([role, text], i) =>
      (before = { role, text, time: START + n * DAY + i * 60000, model: role === "ai" ? (n % 2 ? "model-a" : "model-b") : "", before }));
    return { id: `example ${n}`, tool: "ChatGPT", title: t[`q${n}`], url: "", messages };
  });
}
