// Reads the data exports of ChatGPT and Claude, and the session files of Claude Code and Codex, into one shape:
// {id, tool, title, url, messages: [{role: "me"|"ai", text, time (ms), model, before, file}]}
// `file`: a picture, a file or a long pasted text came with it. `before` is the message that this one follows. A chat can branch, so it is not always the one before it in the list.
import { unzip } from "./zip.js";

/** Files with chats in an export or a folder of sessions. */
export const NAMES = /(^|\/)conversations(-\d+)?\.json$|\.jsonl$/i;

/** {chats, damaged}: the chats of one file, and the names of what is broken or too large in it. */
export async function readExport(file, pause = () => {}) {
  const chats = [], damaged = [], isZip = /\.zip$/i.test(file.name);
  const tried = async (name, read) => {
    try { return await read(); } catch (error) { console.warn(name, error); if (!damaged.includes(name)) damaged.push(name); }
  };
  for (const source of isZip ? (await tried(file.name, async () => (await unzip(file)).filter((f) => NAMES.test(f.name)))) || [] : [file]) {
    await pause();
    const text = await tried(source.name, () => source.text());
    if (text === "" && source.size) damaged.push(source.name); // more than a browser can hold in one text
    if (!text) continue;
    if (/\.jsonl$/i.test(source.name)) chats.push(await tried(source.name, () => session(text, source.name)));
    else for (const c of [await tried(source.name, () => JSON.parse(text))].flat()) chats.push(await tried(source.name, () => (c?.mapping ? chatgpt(c) : c?.chat_messages ? claude(c) : null)));
  }
  return { chats: chats.filter((c) => c?.messages.length), damaged: isZip || NAMES.test(file.name) ? damaged : [] };
}

/** Milliseconds; ChatGPT writes seconds. 0 if it is no date. */
function when(x) {
  const time = typeof x === "number" ? x * (x < 1e11 ? 1000 : 1) : Date.parse(x);
  return time > 0 && time < 1e13 ? time : 0;
}
const string = (x) => (typeof x === "string" ? x : "");
const add = (messages, role, text, time, model, before, file) => {
  const message = { role, text, time: when(time), model: string(model), before, file: Boolean(file) };
  messages.push(message);
  return message;
};

function chatgpt(c) {
  const messages = [], kept = new Map();
  const read = (id) => {
    const node = c.mapping[id], m = node.message, role = { user: "me", assistant: "ai" }[m?.author?.role], { content_type: type, parts, text = "" } = m?.content || {};
    if (!role || m.metadata?.is_visually_hidden_from_conversation || (m.recipient || "all") !== "all") return null; // a search, a script, a canvas
    if (/^(thoughts|reasoning_recap|code|execution_output|computer_output|tether_\w+|system_error|model_editable_context|user_editable_context)$/.test(type)) return null;
    const said = [...(parts || []).map((p) => (typeof p === "string" ? p : p?.text || "")), text].filter(Boolean).join("\n").replace(/\ue200[^\ue201]{0,2000}\ue201|【[^】]{0,80}†[^】]{0,80}】/g, "").trim();
    return said && { role, said, time: m.create_time || c.create_time, model: role === "ai" ? m.metadata?.model_slug || c.default_model_slug || "" : "", file: m.metadata?.attachments?.length || (parts || []).some((p) => p?.asset_pointer) };
  };
  // Parents first. The list of a long chat can be deeper than a function may call itself.
  for (const start of Object.keys(c.mapping)) {
    const path = [], seen = new Set();
    for (let id = start; id && c.mapping[id] && !kept.has(id) && !seen.has(id); id = c.mapping[id].parent) { path.push(id); seen.add(id); }
    for (const id of path.reverse()) {
      const before = kept.get(c.mapping[id].parent), m = read(id);
      kept.set(id, m ? add(messages, m.role, m.said, m.time, m.model, before, m.file) : before);
    }
  }
  const id = c.conversation_id || c.id;
  return chat("ChatGPT", id, c.title, `https://chatgpt.com/c/${id}`, messages);
}

function claude(c) {
  const messages = [], kept = new Map();
  let last;
  for (const m of c.chat_messages) {
    const parts = (m.content || []).filter((p) => p.type === "text").map((p) => p.text), text = (parts.join("\n") || m.text || "").trim();
    // Newer exports say which message this one answers; older ones are simply in order.
    const before = "parent_message_uuid" in m ? kept.get(m.parent_message_uuid) : last;
    if (text) last = add(messages, m.sender === "human" ? "me" : "ai", text, m.created_at || c.created_at, m.sender === "human" ? "" : m.model || c.model || "", before, m.attachments?.length || m.files?.length);
    if (m.uuid) kept.set(m.uuid, text ? last : before);
  }
  return chat("Claude", c.uuid, c.name, `https://claude.ai/chat/${c.uuid}`, messages);
}

/** One session of Claude Code (~/.claude/projects) or Codex (~/.codex/sessions): one record on each line. */
function session(text, name) {
  const messages = [], kept = new Map();
  let last, tool = "", id = name.replace(/^.*\/|\.jsonl$/g, ""), model = "", title = "";
  // What the programs put into the person's messages: commands, reminders, the project's instructions.
  const typed = (said) => !/^\s*(<[a-z][\w-]*[ >]|# AGENTS\.md|Caveat: |\[Request interrupted)/.test(said);
  const say = (role, content, time, before) => {
    const parts = content.filter((x) => /^(input_|output_)?text$/.test(x.type)).map((x) => x.text);
    const said = parts.filter((p) => typeof p === "string" && p.trim()).join("\n").replace(/^\s*# Context from my IDE setup:.*?## My request for Codex:/s, "").trim();
    if (!said || (role === "me" && !typed(said))) return before;
    if (role === "me") title ||= said.split("\n")[0].slice(0, 80);
    return (last = add(messages, role, said, time, role === "ai" ? model : "", before, content.some((x) => /image|document/.test(x.type))));
  };
  for (const line of text.split("\n")) {
    let r;
    try { r = JSON.parse(line); } catch { continue; } // the last line of a session that still runs can be cut off
    const p = r?.payload, m = r?.message;
    if (p) { // Codex
      tool = "Codex";
      if (r.type === "session_meta") id = p.id || id;
      if (r.type === "turn_context") model = p.model || model;
      if (r.type === "response_item" && p.type === "message" && /^(user|assistant)$/.test(p.role)) say(p.role === "user" ? "me" : "ai", p.content || [], r.timestamp, last);
    } else if (r?.uuid) { // Claude Code
      // Going back to an earlier point starts a second branch. Tool calls and notes stand between the messages and are part of the way.
      const parent = r.parentUuid ?? r.logicalParentUuid, before = "parentUuid" in r ? kept.get(parent) : last;
      kept.set(r.uuid, before);
      if (!/^(user|assistant)$/.test(r.type) || !m || r.isSidechain || r.isMeta || r.isCompactSummary) continue;
      tool ||= "Claude Code";
      id = r.sessionId || id;
      model = m.model || model;
      kept.set(r.uuid, say(r.type === "user" ? "me" : "ai", typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content || [], r.timestamp, before));
    }
  }
  return tool ? chat(tool, id, title, "", messages) : null;
}

let nameless = 0;
function chat(tool, id, title, url, messages) {
  const known = /^[\w-]+$/.test(id); // the id becomes a part of a link
  return { id: `${tool} ${known ? id : `without id ${++nameless}`}`, tool, title: string(title), url: known ? url : "", messages };
}
