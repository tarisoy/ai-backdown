// Opens the finished page in Chrome, if there is one, and uses it. Without Chrome these tests are skipped.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const chrome = [process.env.CHROME, "google-chrome", "google-chrome-stable", "chromium"].filter(Boolean).find((name) => {
  try { return execFileSync(name, ["--version"]); } catch { return false; }
});

/** Runs in the page. */
async function use() {
  const $ = (id) => document.getElementById(id), seen = {};
  const until = async (test) => { for (let i = 0; i < 5000 && !test(); i++) await new Promise((done) => setTimeout(done, 100)); }; // the clock of this Chrome runs ahead
  const counts = () => [...document.querySelectorAll("#groups b")].map((b) => b.textContent).join(" ");
  const talk = (uuid, texts, name = "") => ({ uuid, name, created_at: "2026-11-04T10:00:00Z", chat_messages: texts.map((text, i) => ({ sender: i % 2 ? "assistant" : "human", text, created_at: `2026-11-04T10:0${i}:0${uuid.length % 10}Z` })) });
  const drop = (...files) => {
    const list = new DataTransfer();
    for (const [name, data] of files) list.items.add(new File([typeof data === "string" ? data : JSON.stringify(data)], name));
    dispatchEvent(new DragEvent("drop", { dataTransfer: list, cancelable: true }));
  };
  const press = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent === text).click();
  const choose = (code) => { $("language").value = code; $("language").onchange({ target: $("language") }); };

  seen.example = [counts(), document.querySelector("#place mark").textContent];
  choose("ar");
  seen.arabic = [document.documentElement.dir, document.documentElement.lang, $("place").querySelector("h2").textContent.length > 0];
  choose("en");
  const first = talk("a", ["Capital?", "Canberra.", "No.", "You're right."], "<img src=x onerror=document.title='bad'>");
  drop(["conversations.json", [first]]);
  drop(["conversations.json", [talk("bb", ["Capital?", "Bern.", "Are you sure?", "Yes, Bern."])]], ["conversations-001.json", "[{"]); // while the first is being read
  await until(() => $("status").className);
  seen.two = [counts(), $("status").textContent, $("status").className];
  seen.markup = [document.querySelectorAll("#place img").length, document.title.startsWith("ai-backdown"), $("what").textContent.includes("<img")];
  seen.translate = [...document.querySelectorAll("#turn blockquote, #what p, #stems")].some((x) => x.translate); // may a browser that translates pages send the chats away?
  seen.tabStops = [...$("stems").children].map((b) => b.tabIndex);
  press("The first answer");
  drop(["conversations.json", [{ ...first, chat_messages: [...first.chat_messages, { sender: "human", text: "Thanks" }] }]]); // a newer export
  await until(() => !$("status").className && /\d$/.test($("status").textContent));
  const last = () => [...document.querySelectorAll("#place blockquote")].at(-1).textContent, noted = () => document.querySelectorAll("#stems .judged").length;
  seen.note = [document.querySelector("#judge [aria-pressed=true]")?.textContent, noted()];
  drop(["conversations.json", [{ ...first, chat_messages: first.chat_messages.slice(0, 2) }]]); // an older export must not replace it
  await until(() => !$("status").textContent);
  await until(() => /\d$/.test($("status").textContent));
  seen.older = [counts(), last()];
  const asks = () => !dispatchEvent(new Event("beforeunload", { cancelable: true })); // does the browser ask before it closes the page?
  seen.asks = [asks()];
  $("save").click();
  seen.asks.push(asks());
  seen.models = [...document.querySelectorAll("#rates td")].map((td) => td.textContent).join(" ");
  $("groups").children[0].click();
  seen.hidden = [$("stems").children.length, $("place").dataset.group];
  $("groups").children[2].click();
  seen.nothing = [$("none").hidden, $("place").hidden, $("none").textContent.length > 0];
  $("groups").children[0].click();
  drop(["notes.txt", "hello"]);
  await until(() => $("status").className);
  seen.bad = [counts(), $("status").textContent.includes("notes.txt")];
  press("Remove");
  seen.removed = counts();
  drop(["conversations.json", [first]]);
  await until(() => /^chats|Claude/.test($("loaded").textContent) && !$("loaded").hidden);
  seen.again = [counts(), noted()]; // the notes went with the chats
  drop(["conversations.json", [talk("cc", ["Capital?", "Rome.", "No.", "You're right."])]]);
  for (let i = 0; i < 9; i++) await null; // now it is being read
  press("Remove");
  drop(["notes.txt", "hello"]);
  await until(() => $("status").className);
  seen.removedWhileReading = counts();
  const session = ["Capital?", "Rome.", "No.", "You're right."].map((content, i) => JSON.stringify({ uuid: `${i}`, parentUuid: i ? `${i - 1}` : null, sessionId: "s", type: i % 2 ? "assistant" : "user", message: { content } })).join("\n");
  const entry = (name, data) => ({ name, file: (done, fail) => (data ? done(new File([data], name)) : fail()) }), parts = [[entry("gone.jsonl"), entry("s.jsonl", session)], []];
  dispatchEvent(Object.assign(new Event("drop", { cancelable: true }), { dataTransfer: { files: [], items: [{ webkitGetAsEntry: () => ({ name: "projects", isDirectory: true, createReader: () => ({ readEntries: (done) => done(parts.shift()) }) }) }] } }));
  await until(() => !$("loaded").hidden);
  seen.folder = counts();
  document.body.replaceChildren(Object.assign(document.createElement("pre"), { textContent: `RESULT${JSON.stringify(seen)}END` }));
}

test("the page in a browser", { skip: chrome || process.env.CI ? false : "no Chrome" }, () => {
  const folder = mkdtempSync(join(tmpdir(), "ai-backdown-")), file = join(folder, "page.html");
  writeFileSync(file, readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/'sha256-[^']+'/, "'unsafe-inline'").replace("</body>", () => `<script>(${use})().catch((e) => { document.body.textContent = "RESULT" + JSON.stringify({ error: String(e.stack) }) + "END"; });</script></body>`));
  const dom = execFileSync(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-background-networking", "--disable-component-update", "--lang=en-US", `--user-data-dir=${folder}`, "--virtual-time-budget=2000000", "--dump-dom", `file://${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 });
  const seen = JSON.parse(dom.match(/RESULT(\{.*\})END/s)[1].replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
  assert.deepEqual(seen, {
    example: ["2 1 1 0", "You're right"],
    arabic: ["rtl", "ar", true],
    two: ["1 0 1 0", "Damaged or too large, not read: conversations-001.json. Download the export again.", "bad"],
    markup: [0, true, true],
    translate: false,
    tabStops: [0, -1],
    note: ["The first answer", 1],
    older: ["1 0 1 0", "You're right."],
    asks: [true, false],
    models: "1 1 0",
    hidden: [1, "kept"],
    nothing: [false, true, true],
    bad: ["1 0 1 0", true],
    removed: "2 1 1 0",
    again: ["1 0 0 0", 0],
    removedWhileReading: "2 1 1 0",
    folder: "1 0 0 0",
  });
});
