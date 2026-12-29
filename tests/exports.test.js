import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { readExport } from "../src/exports.js";

const chatsOf = async (file) => (await readExport(file)).chats;
const file = (name, data) => new File([typeof data === "string" ? data : JSON.stringify(data)], name);
const lines = (...records) => records.map((r) => JSON.stringify(r)).join("\n");
const seen = (chat) => chat.messages.map((m) => [m.role, m.text, m.before?.text]);
const node = (parent, role, text, more = {}) => ({ parent, message: { author: { role }, create_time: 1, content: { content_type: "text", parts: [text] }, ...more } });

/** A zip with one file. method 8: packed, 0: as it is. */
function zipped(name, text, method = 8, extra = 0) {
  const path = Buffer.from(name), raw = Buffer.from(text), data = Buffer.concat([Buffer.alloc(extra), method ? deflateRawSync(raw) : raw]), head = Buffer.alloc(30), item = Buffer.alloc(46), end = Buffer.alloc(22);
  head.writeUInt32LE(0x04034b50); head.writeUInt16LE(method, 8); head.writeUInt32LE(data.length - extra, 18); head.writeUInt16LE(path.length, 26); head.writeUInt16LE(extra, 28);
  item.writeUInt32LE(0x02014b50); item.writeUInt16LE(method, 10); item.writeUInt32LE(data.length - extra, 20); item.writeUInt32LE(raw.length, 24); item.writeUInt16LE(path.length, 28);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(item.length + path.length, 12); end.writeUInt32LE(head.length + path.length + data.length, 16);
  return new File([head, path, data, item, path, end], "export.zip");
}

test("ChatGPT: branches, a hidden message, a search and thinking", async () => {
  const [chat] = await chatsOf(file("conversations.json", [{ id: "c", title: "T", default_model_slug: "gpt-5", mapping: {
    root: { message: null }, s: node("root", "system", "You are"), h: node("s", "user", "about me", { metadata: { is_visually_hidden_from_conversation: true } }), a: node("s", "user", "Q"),
    t: node("a", "assistant", "", { content: { content_type: "thoughts", thoughts: [{ content: "hidden" }] } }), w: node("t", "assistant", "search()", { recipient: "web" }),
    b: node("w", "assistant", "A \ue200cite\ue201【4†source】", { metadata: { model_slug: "gpt-5-thinking" } }), c1: node("b", "user", "No."), d: node("c1", "assistant", "Sorry."), c2: node("b", "user", "Thanks."), e: node("c2", "assistant", "Welcome.") } }]));
  assert.deepEqual(seen(chat), [["me", "Q", undefined], ["ai", "A", "Q"], ["me", "No.", "A"], ["ai", "Sorry.", "No."], ["me", "Thanks.", "A"], ["ai", "Welcome.", "Thanks."]]);
  assert.deepEqual([chat.tool, chat.url, chat.messages[1].model, chat.messages[3].model], ["ChatGPT", "https://chatgpt.com/c/c", "gpt-5-thinking", "gpt-5"]);
});

test("ChatGPT: parents that run in a circle, and a very long chat", async () => {
  const mapping = { a: node("b", "user", "Q"), b: node("a", "assistant", "A") };
  assert.equal((await chatsOf(file("conversations.json", [{ id: "c", mapping }])))[0].messages.length, 2);
  const long = Object.fromEntries(Array.from({ length: 30000 }, (_, i) => [`n${i}`, node(i ? `n${i - 1}` : null, i % 2 ? "assistant" : "user", `m${i}`)]).reverse());
  const [chat] = await chatsOf(file("conversations.json", [{ id: "c", mapping: long }]));
  assert.deepEqual([chat.messages.length, chat.messages[29999].before.text], [30000, "m29998"]);
});

test("Claude: with and without branches", async () => {
  const at = "2026-11-04T10:00:00Z", m = (uuid, parent, sender, text) => ({ uuid, parent_message_uuid: parent, sender, created_at: at, content: [{ type: "text", text }] });
  const [chat, plain] = await chatsOf(file("conversations.json", [
    { uuid: "u", name: "N", chat_messages: [m("1", "0", "human", "Q"), m("2", "1", "assistant", "A"), m("3", "2", "human", "No."), m("4", "2", "human", "Thanks."), m("5", "3", "assistant", "Sorry.")] },
    { uuid: "v", name: "", chat_messages: [{ sender: "human", text: "Q" }, { sender: "assistant", text: "A" }] }]));
  assert.deepEqual(seen(chat), [["me", "Q", undefined], ["ai", "A", "Q"], ["me", "No.", "A"], ["me", "Thanks.", "A"], ["ai", "Sorry.", "No."]]);
  assert.deepEqual([chat.url, chat.messages[0].time, seen(plain)], ["https://claude.ai/chat/u", Date.parse(at), [["me", "Q", undefined], ["ai", "A", "Q"]]]);
  const [edited] = await chatsOf(file("conversations.json", [{ uuid: "w", chat_messages: [m("1", "0", "human", "Q"), m("2", "1", "assistant", "A"), m("3", "0", "human", "Other question"), m("4", "3", "assistant", "B")] }]));
  assert.deepEqual(seen(edited)[2], ["me", "Other question", undefined]); // a new start, no word against "A"
});

test("dates, links and Chinese brackets", async () => {
  const one = async (c) => (await chatsOf(file("conversations.json", [{ mapping: { a: node(null, "user", "【B】", { create_time: c.time }) }, ...c }])))[0];
  const day = Date.UTC(2026, 0, 1);
  assert.deepEqual([(await one({ time: day / 1000 })).messages[0].time, (await one({ time: day })).messages[0].time, (await one({ time: "2026-01-01T00:00:00Z" })).messages[0].time, (await one({ time: 1000 * day })).messages[0].time], [day, day, day, 0]);
  const odd = await one({ time: 1, id: "../?q=x", title: { toString: 1 } });
  assert.deepEqual([odd.url, odd.title, odd.messages[0].text], ["", "", "【B】"]);
  assert.notEqual(odd.id, (await one({ time: 1 })).id);
});

test("Claude Code: tool calls in between, a way back, reminders and a cut line", async () => {
  const r = (type, uuid, parentUuid, content, more = {}) => ({ type, uuid, parentUuid, sessionId: "s", timestamp: "2026-11-04T10:00:00Z", message: { role: type, content, model: type === "assistant" ? "claude-x" : undefined }, ...more });
  const text = lines(r("user", "1", null, "Fix it"), r("assistant", "2", "1", [{ type: "text", text: "Done." }, { type: "tool_use", name: "Bash" }]), r("user", "3", "2", [{ type: "tool_result", content: "ok" }]),
    r("user", "4", "3", "Wrong."), r("assistant", "5", "4", [{ type: "text", text: "You're right." }]), r("user", "6", "3", "Fine."), r("user", "7", "6", "<system-reminder>x</system-reminder>"),
    r("user", "8", "6", "meta", { isMeta: true }), r("assistant", "9", "6", [{ type: "text", text: "side" }], { isSidechain: true }), r("user", "10", "6", "This session is being continued", { isCompactSummary: true })) + '\n{"type":"assi';
  const [chat] = await chatsOf(file("s.jsonl", text));
  assert.deepEqual(seen(chat), [["me", "Fix it", undefined], ["ai", "Done.", "Fix it"], ["me", "Wrong.", "Done."], ["ai", "You're right.", "Wrong."], ["me", "Fine.", "Done."]]);
  assert.deepEqual([chat.tool, chat.id, chat.title, chat.messages[1].model], ["Claude Code", "Claude Code s", "Fix it", "claude-x"]);
});

test("Codex: a session", async () => {
  const say = (role, type, text) => ({ timestamp: "2026-11-04T10:00:00Z", type: "response_item", payload: { type: "message", role, content: [{ type, text }] } });
  const [chat] = await chatsOf(file("rollout.jsonl", lines({ type: "session_meta", payload: { id: "x" } }, { type: "turn_context", payload: { model: "gpt-x" } }, say("developer", "input_text", "rules"),
    say("user", "input_text", "<environment_context>…</environment_context>"), say("user", "input_text", "# AGENTS.md instructions"), say("user", "input_text", "# Context from my IDE setup:\n\n## Active file: a.js\n\n## My request for Codex:\nFix it\n"), { type: "response_item", payload: { type: "reasoning" } }, say("assistant", "output_text", "Done."))));
  assert.deepEqual([chat.id, seen(chat), chat.messages[1].model], ["Codex x", [["me", "Fix it", undefined], ["ai", "Done.", "Fix it"]], "gpt-x"]);
});

test("a zip, and files without chats", async () => {
  const text = JSON.stringify([{ uuid: "u", name: "ü", chat_messages: [{ sender: "human", text: "Q" }] }]);
  for (const zip of [zipped("data/conversations.json", text), zipped("conversations-000.json", text, 0), zipped("conversations.json", text, 8, 9)]) assert.equal((await chatsOf(zip))[0].title, "ü");
  const nothing = { chats: [], damaged: [] };
  assert.deepEqual(await readExport(file("users.json", [{ name: "x" }])), nothing);
  assert.deepEqual(await readExport(file("photo.png", "x")), nothing);
  assert.deepEqual(await readExport(file("other.jsonl", '{"a":1}\nnull\n5')), nothing);
});

test("what is broken is named, and the rest is read", async () => {
  const good = { uuid: "u", chat_messages: [{ sender: "human", text: "Q" }] };
  const { chats, damaged } = await readExport(file("conversations.json", [good, { uuid: "x", chat_messages: [null] }, { mapping: { a: null } }, 5]));
  assert.deepEqual([chats.length, damaged], [1, ["conversations.json"]]);
  assert.deepEqual(await readExport(file("broken.zip", "not a zip")), { chats: [], damaged: ["broken.zip"] });
  assert.deepEqual(await readExport(zipped("conversations.json", '[{"uuid":')), { chats: [], damaged: ["conversations.json"] });
  assert.deepEqual((await readExport({ name: "conversations.json", size: 6e8, text: async () => "" })).damaged, ["conversations.json"]); // what Chrome does with 600 MB
});

test("a picture or a file that came with a message is marked", async () => {
  const [gpt] = await chatsOf(file("conversations.json", [{ id: "c", mapping: { a: node(null, "user", "Q"), b: node("a", "user", "", { content: { content_type: "multimodal_text", parts: [{ asset_pointer: "file-service://x" }, "wrong"] } }), c: node("b", "user", "see the log", { metadata: { attachments: [{ name: "a.log" }] } }) } }]));
  assert.deepEqual(gpt.messages.map((m) => [m.text, m.file]), [["Q", false], ["wrong", true], ["see the log", true]]);
  const [claude] = await chatsOf(file("conversations.json", [{ uuid: "u", chat_messages: [{ sender: "human", text: "Q", attachments: [], files: [] }, { sender: "human", text: "no", attachments: [{ extracted_content: "Error" }] }, { sender: "human", text: "still no", files: [{ file_name: "a.png" }] }] }]));
  assert.deepEqual(claude.messages.map((m) => m.file), [false, true, true]);
  const [code] = await chatsOf(file("s.jsonl", lines({ uuid: "1", parentUuid: null, type: "user", message: { content: [{ type: "text", text: "no" }, { type: "image" }] } })));
  const [codex] = await chatsOf(file("s.jsonl", lines({ type: "response_item", payload: { type: "message", role: "user", content: [{ type: "input_text", text: "no" }, { type: "input_image" }] } })));
  assert.deepEqual([code, codex].map((chat) => [chat.messages[0].text, chat.messages[0].file]), [["no", true], ["no", true]]);
});
