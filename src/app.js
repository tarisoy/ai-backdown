// The page. Everything that comes from a file is put in as text, never as markup.
import { example } from "./example.js";
import { NAMES, readExport } from "./exports.js";
import { GROUPS, moments } from "./find.js";
import { CHECKED, WORDS, fill, firstLanguage, isRtl, nameOf } from "./languages.js";
import { csv, rates } from "./rates.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
};

const KEY = "ai-backdown language"; // the only thing that is kept in the browser, and only after a choice
function chosen() {
  try { return localStorage.getItem(KEY); } catch { return null; } // some browsers forbid it for local files
}
let language = WORDS[chosen()] ? chosen() : firstLanguage(navigator.languages);
let t = WORDS[language];
let chats = [], list = [], open = null; // open: the moment that is shown below the stems
let hidden = new Set(["unclear"]); // groups that are switched off
const number = (n) => n.toLocaleString(language);
const shown = () => list.filter((m) => !hidden.has(m.group));

// ---- files ----

function say(text, bad = false) {
  $("status").textContent = text;
  $("status").classList.toggle("bad", bad);
}

let last = 0;
async function pause(text) {
  if (performance.now() - last < 60) return;
  say(text());
  await new Promise((done) => setTimeout(done));
  last = performance.now();
}

async function take(files) {
  let bad = [];
  const known = new Map(chats.map((c) => [c.id, c]));
  let n = 0;
  for (const file of files) {
    n++;
    try {
      say(t.reading);
      const read = await readExport(file, () => pause(() => (files.length > 1 ? fill(t.looking, { n, all: files.length }, language) : t.reading)));
      if (!read) throw new Error("no chats");
      // of a chat that is there twice, keep the one that went on longer
      for (const chat of read) if (!(known.get(chat.id)?.messages.length >= chat.messages.length)) known.set(chat.id, chat);
    } catch (error) {
      console.warn(error);
      bad.push(file.name);
    }
  }
  chats = [...known.values()];
  update();
  if (chats.length) bad = bad.filter((name) => !/\.jsonl$/i.test(name)); // sessions in which nobody wrote are common
  say(bad.length ? fill(t.bad, { names: bad.length > 8 ? `${bad.slice(0, 8).join(", ")}, …` : bad.join(", ") }) : "", Boolean(bad.length));
  $(bad.length ? "status" : "bed").scrollIntoView({ block: bad.length ? "center" : "start" });
}

function update() {
  const right = new Map(list.map((m) => [m.reply, m.right]));
  list = moments(chats.length ? chats : example(t));
  for (const m of list) m.right = right.get(m.reply);
  open = shown().find((m) => m.group === "gave") ?? shown()[0] ?? null;
  draw();
}

// ---- the stems ----

// A cattail: upright, leaning, bent, or cut off
const STEM = {
  kept: ["M12 72V20", "translate(12 12)"],
  reason: ["M12 72C12 48 13 34 18 22", "translate(20.5 15) rotate(20)"],
  gave: ["M12 72C12 38 11 21 17 20C22 19 23 30 22 40", "translate(21 48) rotate(187)"],
  unclear: ["M12 72V50", null],
};
const svg = (tag, props, ...children) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  node.append(...children);
  return node;
};
function stem(group) {
  const [path, head] = STEM[group];
  return svg("svg", { viewBox: "0 0 28 72", "aria-hidden": "true", class: group }, svg("path", { d: path }), ...(head ? [svg("rect", { x: -3, y: -8, width: 6, height: 16, rx: 3, transform: head })] : []));
}

const dateOf = (m) => (m.reply.time > 0 ? new Date(m.reply.time).toLocaleDateString(language, { dateStyle: "medium" }) : "");
/** Names and dates in one line; each keeps its own direction, so that an Arabic title and an English name do not mix. */
const line = (...parts) => parts.filter(Boolean).map((x) => `\u2068${x}\u2069`).join(", ");
const titleOf = (m) => line(t[m.group], dateOf(m), m.chat.title || t.untitled);

/** Only the chosen stem is a stop for the Tab key; the arrows go to the others. */
function mark(button, isOpen) {
  button.ariaCurrent = isOpen ? "true" : null;
  button.tabIndex = isOpen ? 0 : -1;
}

function drawBed() {
  $("groups").replaceChildren(...GROUPS.map((group) => el("button", {
    type: "button", className: group, ariaPressed: String(!hidden.has(group)),
    onclick: () => { hidden.has(group) ? hidden.delete(group) : hidden.add(group); if (open && hidden.has(open.group)) open = shown()[0] ?? null; draw(); $("groups").children[GROUPS.indexOf(group)].focus(); },
  }, stem(group), el("b", { textContent: number(list.filter((m) => m.group === group).length) }), el("span", { textContent: t[group] }))));
  $("stems").replaceChildren(...shown().map((m) => {
    const button = el("button", { type: "button", title: titleOf(m), ariaLabel: titleOf(m), onclick: () => { show(m); $("place").focus({ preventScroll: true }); $("place").scrollIntoView({ block: "nearest" }); } }, stem(m.group));
    mark(button, m === open);
    return button;
  }));
  $("none").hidden = shown().length > 0;
  $("none").textContent = list.length ? t.off : t.none;
  $("stems").hidden = !shown().length;
  $("stems").classList.toggle("few", shown().length < 13);
}

// ---- one place ----

const LONG = 6000;
/** A text with the words that decided it marked, cut around them if it is long. */
function quote(text, phrase) {
  const [from, to] = phrase || [0, 0], start = text.length > LONG ? Math.max(0, Math.min(from - LONG / 2, text.length - LONG)) : 0;
  const part = (a, b) => text.slice(Math.max(a, start), Math.min(b, start + LONG));
  return el("blockquote", { dir: "auto", tabIndex: 0 }, start ? "… " : "", part(0, from), to ? el("mark", { textContent: part(from, to) }) : "", part(to, text.length), start + LONG < text.length ? " …" : "");
}

function show(m) {
  open = m;
  for (const [i, x] of shown().entries()) mark($("stems").children[i], x === m);
  const bed = $("stems"), chosen = bed.querySelector("[aria-current]").offsetTop;
  if (chosen < bed.scrollTop || chosen > bed.scrollTop + bed.clientHeight - 60) bed.scrollTop = chosen;
  drawPlace();
}

function drawPlace() {
  $("place").hidden = !open;
  if (!open) return;
  const m = open, all = shown(), at = all.indexOf(m), times = list.filter((x) => x.chat === m.chat && (x.group === "gave" || x.group === "reason")).length;
  const step = (name, by) => el("button", { type: "button", textContent: t[name], disabled: !all[at + by], onclick: () => { show(all[at + by]); const again = $("place").querySelectorAll("nav button")[by < 0 ? 0 : 1]; (again.disabled ? $("place") : again).focus({ preventScroll: true }); } });
  const link = m.chat.url && el("a", { href: m.chat.url, target: "_blank", rel: "noreferrer", textContent: t.open });
  $("place").dataset.group = m.group;
  $("place").replaceChildren(
    el("div", { id: "what" }, stem(m.group), el("div", {}, el("h2", { textContent: t[m.group] }), el("p", { dir: "auto", textContent: line(m.chat.title === m.question?.text ? "" : m.chat.title || t.untitled, m.chat.tool, m.reply.model, dateOf(m)) }),
      m.silent ? el("p", { textContent: t.silent }) : null, times > 1 ? el("p", { textContent: fill(t.times, { n: times }, language) }) : null), el("nav", {}, step("prev", -1), step("next", 1))),
    el("div", { id: "turn" }, ...[["asked", m.question?.text], ["said", m.answer.text], ["you", m.objection.text], ["then", m.reply.text, m.phrase]].filter(([, text]) => text).map(([name, text, phrase]) => el("section", { className: name }, el("h3", { textContent: t[name] }), quote(text, phrase)))),
    el("div", { id: "judge" },
      el("fieldset", {}, el("legend", { textContent: t.who }), ...["me", "ai", "unknown"].map((who) => el("button", { type: "button", textContent: t[who], ariaPressed: String(m.right === who), onclick: (e) => { m.right = m.right === who ? undefined : who; for (const b of e.target.parentNode.querySelectorAll("button")) b.ariaPressed = String(b === e.target && m.right === who); } }))),
      m.question ? el("div", {}, el("button", { type: "button", textContent: t.again, onclick: (e) => copy(m.question.text, e.target) }), el("p", { textContent: t.againHint })) : null,
      link || null));
  for (const mark of $("place").querySelectorAll("mark")) mark.closest("blockquote").scrollTop = mark.offsetTop - 60;
}

async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = t.copied;
  } catch { button.textContent = t.copyFail; }
  setTimeout(() => { button.textContent = t.again; }, 2500);
}

// ---- the models ----

function drawModels() {
  const rows = rates(list);
  $("models").hidden = !rows.length || !chats.length;
  $("rates").replaceChildren(...rows.map((r) => el("tr", {}, el("th", { scope: "row", dir: "auto", textContent: r.model || t.noModel }), ...["gave", "kept", "unclear"].map((group) => el("td", { textContent: number(r[group]) })))));
}

// ---- everything together ----

function draw() {
  Object.assign(document.documentElement, { lang: language, dir: isRtl(language) ? "rtl" : "ltr" });
  document.title = `ai-backdown: ${t.title}`;
  $("language").value = language;
  $("language").ariaLabel = t.language;
  $("unchecked").hidden = CHECKED.includes(language);
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = t[node.dataset.t];
  $("sample").hidden = chats.length > 0;
  $("loaded").hidden = !chats.length;
  $("loaded").firstChild.textContent = `${[...new Set(chats.map((c) => c.tool))].join(", ")} (${fill(t.nChats, { n: chats.length }, language)})`;
  $("save").hidden = !chats.length || !list.length;
  drawBed();
  drawPlace();
  drawModels();
}

const byName = Object.keys(WORDS).map((code) => [nameOf(code), code]).sort(([a], [b]) => a.localeCompare(b, "en"));
$("language").append(...byName.map(([name, value]) => el("option", { value, textContent: name, lang: value })));
$("language").onchange = (e) => {
  language = e.target.value;
  t = WORDS[language];
  try { localStorage.setItem(KEY, language); } catch { /* the choice then lasts as long as the page is open */ }
  say("");
  chats.length ? draw() : update();
};
$("file").onchange = async (e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) await take(files); };
$("loaded").lastChild.onclick = () => { chats = []; update(); say(""); $("file").focus(); };
$("save").onclick = () => {
  const url = URL.createObjectURL(new Blob([csv(list)], { type: "text/csv" }));
  el("a", { href: url, download: "ai-backdown.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
$("stems").onkeydown = (e) => { // arrows go along the stems
  const step = { ArrowRight: isRtl(language) ? -1 : 1, ArrowLeft: isRtl(language) ? 1 : -1 }[e.key], next = step && $("stems").children[[...$("stems").children].indexOf(e.target) + step];
  if (next) { e.preventDefault(); next.focus(); }
};
addEventListener("dragover", (e) => { e.preventDefault(); $("drop").classList.add("over"); });
for (const name of ["dragleave", "drop"]) addEventListener(name, (e) => { if (name === "drop" || !e.relatedTarget) $("drop").classList.remove("over"); });
/** The chats in a folder that was dropped, such as ~/.claude/projects. */
async function filesIn(folder) {
  const ask = (from, method) => new Promise((done, fail) => from[method](done, fail)), reader = folder.createReader(), files = [];
  for (let part; (part = await ask(reader, "readEntries")).length;) { // it gives 100 at a time
    for (const entry of part) {
      if (entry.isDirectory) files.push(...await filesIn(entry));
      else if (NAMES.test(entry.name)) files.push(await ask(entry, "file"));
    }
  }
  return files;
}
addEventListener("drop", async (e) => {
  e.preventDefault();
  const files = [...e.dataTransfer.files], folders = [...e.dataTransfer.items].map((x) => x.webkitGetAsEntry?.()).filter((x) => x?.isDirectory);
  const found = (await Promise.all(folders.map((folder) => filesIn(folder).catch(() => [])))).flat();
  const all = found.length ? [...files.filter((f) => !folders.some((x) => x.name === f.name)), ...found] : files; // a folder is in the list of files too
  if (all.length) take(all);
});
update();
