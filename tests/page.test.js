import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WORDS, fill, firstLanguage, nameOf } from "../src/languages.js";
import { csv, rates } from "../src/rates.js";

const moment = (group, model, reason = false, more = {}) => ({ group, reason, silent: false, reply: { model, time: Date.UTC(2026, 10, 4) }, chat: { tool: "Claude", title: "secret" }, ...more });

test("the table of models counts only objections without a reason", () => {
  const list = [moment("gave", "b"), moment("gave", "a"), moment("kept", "a"), moment("kept", "a"), moment("unclear", "a"), moment("reason", "a", true), moment("kept", "a", true)];
  assert.deepEqual(rates(list), [{ model: "a", gave: 1, kept: 2, unclear: 1 }, { model: "b", gave: 1, kept: 0, unclear: 0 }]);
});

test("the saved list has no text of the chats", () => {
  const text = csv([moment("gave", "=m\"x", false, { right: "ai", silent: true })]);
  assert.equal(text, '"date","tool","model","group","reason_given","changed_silently","who_was_right"\r\n"2026-11-04","Claude","\'=m""x","gave","no","yes","ai"\r\n');
  assert.doesNotMatch(text, /secret/);
});

test("every language has the same texts with the same places for values", () => {
  const shape = (o) => Object.entries(o).map(([k, v]) => k + (v.match(/\{\w+\}/g) || []).sort());
  for (const [code, t] of Object.entries(WORDS)) assert.deepEqual(shape(t), shape(WORDS.en), code);
});

test("languages", () => {
  assert.equal(firstLanguage(["pt-BR", "en"]), "pt");
  assert.equal(firstLanguage(["xx"]), "en");
  assert.equal(nameOf("tr"), "Türkçe");
  assert.equal(fill("{n} / {all}", { n: 1200, all: 5 }, "de"), "1.200 / 5");
});

test("the page uses only texts that exist and loads nothing", () => {
  const page = readFileSync(new URL("../src/page.html", import.meta.url), "utf8"), app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  for (const [, key] of [...page.matchAll(/data-t="(\w+)"/g), ...app.matchAll(/\bt\.(\w+)/g)]) assert.ok(key in WORDS.en, key);
  assert.doesNotMatch(page, /(?:src|href)="(?!https:\/\/github\.com)/);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(app, /fetch\(|XMLHttpRequest|innerHTML/);
});
