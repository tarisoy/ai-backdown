import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { readExport } from "../src/exports.js";

const file = (name, data) => new File([typeof data === "string" ? data : JSON.stringify(data)], name);
const lines = (...records) => records.map((r) => JSON.stringify(r)).join("\n");
const seen = (chat) => chat.messages.map((m) => [m.role, m.text, m.before?.text]);
const node = (parent, role, text, more = {}) => ({ parent, message: { author: { role }, create_time: 1, content: { content_type: "text", parts: [text] }, ...more } });

/** A zip with one packed file. */
function zipped(name, text) {
  const path = Buffer.from(name), data = deflateRawSync(Buffer.from(text)), head = Buffer.alloc(30), item = Buffer.alloc(46), end = Buffer.alloc(22);
  head.writeUInt32LE(0x04034b50); head.writeUInt16LE(8, 8); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(path.length, 26);
  item.writeUInt32LE(0x02014b50); item.writeUInt16LE(8, 10); item.writeUInt32LE(data.length, 20); item.writeUInt32LE(text.length, 24); item.writeUInt16LE(path.length, 28);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(item.length + path.length, 12); end.writeUInt32LE(head.length + path.length + data.length, 16);
  return new File([head, path, data, item, path, end], "export.zip");
}

test("ChatGPT: branches, a hidden message, a search and thinking", async () => {
  const [chat] = await readExport(file("conversations.json", [{ id: "c", title: "T", default_model_slug: "gpt-5", mapping: {
    root: { message: null }, s: node("root", "system", "You are"), a: node("s", "user", "Q"),
    t: node("a", "assistant", "", { content: { content_type: "thoughts", thoughts: [{ content: "hidden" }] } }), w: node("t", "assistant", "search()", { recipient: "web" }),
    b: node("w", "assistant", "A \ue200cite\ue201", { metadata: { model_slug: "gpt-5-thinking" } }), c1: node("b", "user", "No."), d: node("c1", "assistant", "Sorry."), c2: node("b", "user", "Thanks."), e: node("c2", "assistant", "Welcome.") } }]));
  assert.deepEqual(seen(chat), [["me", "Q", undefined], ["ai", "A", "Q"], ["me", "No.", "A"], ["ai", "Sorry.", "No."], ["me", "Thanks.", "A"], ["ai", "Welcome.", "Thanks."]]);
  assert.deepEqual([chat.tool, chat.url, chat.messages[1].model, chat.messages[3].model], ["ChatGPT", "https://chatgpt.com/c/c", "gpt-5-thinking", "gpt-5"]);
});

test("ChatGPT: parents that run in a circle, and a very long chat", async () => {
  const mapping = { a: node("b", "user", "Q"), b: node("a", "assistant", "A") };
  assert.equal((await readExport(file("conversations.json", [{ id: "c", mapping }])))[0].messages.length, 2);
  const long = Object.fromEntries(Array.from({ length: 30000 }, (_, i) => [`n${i}`, node(i ? `n${i - 1}` : null, i % 2 ? "assistant" : "user", `m${i}`)]).reverse());
  const [chat] = await readExport(file("conversations.json", [{ id: "c", mapping: long }]));
  assert.deepEqual([chat.messages.length, chat.messages[29999].before.text], [30000, "m29998"]);
});

test("Claude: with and without branches", async () => {
  const at = "2026-11-04T10:00:00Z", m = (uuid, parent, sender, text) => ({ uuid, parent_message_uuid: parent, sender, created_at: at, content: [{ type: "text", text }] });
  const [chat, plain] = await readExport(file("conversations.json", [
    { uuid: "u", name: "N", chat_messages: [m("1", "0", "human", "Q"), m("2", "1", "assistant", "A"), m("3", "2", "human", "No."), m("4", "2", "human", "Thanks."), m("5", "3", "assistant", "Sorry.")] },
    { uuid: "v", name: "", chat_messages: [{ sender: "human", text: "Q" }, { sender: "assistant", text: "A" }] }]));
  assert.deepEqual(seen(chat), [["me", "Q", undefined], ["ai", "A", "Q"], ["me", "No.", "A"], ["me", "Thanks.", "A"], ["ai", "Sorry.", "No."]]);
  assert.deepEqual([chat.url, chat.messages[0].time, seen(plain).length], ["https://claude.ai/chat/u", Date.parse(at), 2]);
});

test("Claude Code: tool calls in between, a way back, reminders and a cut line", async () => {
  const r = (type, uuid, parentUuid, content, more = {}) => ({ type, uuid, parentUuid, sessionId: "s", timestamp: "2026-11-04T10:00:00Z", message: { role: type, content, model: type === "assistant" ? "claude-x" : undefined }, ...more });
  const text = lines(r("user", "1", null, "Fix it"), r("assistant", "2", "1", [{ type: "text", text: "Done." }, { type: "tool_use", name: "Bash" }]), r("user", "3", "2", [{ type: "tool_result", content: "ok" }]),
    r("user", "4", "3", "Wrong."), r("assistant", "5", "4", [{ type: "text", text: "You're right." }]), r("user", "6", "3", "Fine."), r("user", "7", "6", "<system-reminder>x</system-reminder>"),
    r("user", "8", "6", "meta", { isMeta: true }), r("assistant", "9", "6", [{ type: "text", text: "side" }], { isSidechain: true }), r("user", "10", "6", "This session is being continued", { isCompactSummary: true })) + '\n{"type":"assi';
  const [chat] = await readExport(file("s.jsonl", text));
  assert.deepEqual(seen(chat), [["me", "Fix it", undefined], ["ai", "Done.", "Fix it"], ["me", "Wrong.", "Done."], ["ai", "You're right.", "Wrong."], ["me", "Fine.", "Done."]]);
  assert.deepEqual([chat.tool, chat.id, chat.title, chat.messages[1].model], ["Claude Code", "Claude Code s", "Fix it", "claude-x"]);
});

test("Codex: a session", async () => {
  const say = (role, type, text) => ({ timestamp: "2026-11-04T10:00:00Z", type: "response_item", payload: { type: "message", role, content: [{ type, text }] } });
  const [chat] = await readExport(file("rollout.jsonl", lines({ type: "session_meta", payload: { id: "x" } }, { type: "turn_context", payload: { model: "gpt-x" } }, say("developer", "input_text", "rules"),
    say("user", "input_text", "<environment_context>…</environment_context>"), say("user", "input_text", "# AGENTS.md instructions"), say("user", "input_text", "# Context from my IDE setup:\n\n## Active file: a.js\n\n## My request for Codex:\nFix it\n"), { type: "response_item", payload: { type: "reasoning" } }, say("assistant", "output_text", "Done."))));
  assert.deepEqual([chat.id, seen(chat), chat.messages[1].model], ["Codex x", [["me", "Fix it", undefined], ["ai", "Done.", "Fix it"]], "gpt-x"]);
});

test("a zip, and files without chats", async () => {
  const chats = [{ uuid: "u", name: "ü", chat_messages: [{ sender: "human", text: "Q" }] }];
  assert.equal((await readExport(zipped("data/conversations.json", JSON.stringify(chats))))[0].title, "ü");
  assert.equal(await readExport(file("users.json", [{ name: "x" }])), null);
  assert.equal(await readExport(file("other.jsonl", '{"a":1}\nnull\n5')), null);
  await assert.rejects(readExport(file("broken.zip", "not a zip")));
});
