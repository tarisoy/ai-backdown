// The languages of the page, and which one a visitor sees first.
import { ar } from "./languages/ar.js";
import { de } from "./languages/de.js";
import { en } from "./languages/en.js";
import { es } from "./languages/es.js";
import { fr } from "./languages/fr.js";
import { it } from "./languages/it.js";
import { ja } from "./languages/ja.js";
import { ko } from "./languages/ko.js";
import { pt } from "./languages/pt.js";
import { ru } from "./languages/ru.js";
import { tr } from "./languages/tr.js";
import { zh } from "./languages/zh.js";

export const WORDS = { ar, de, en, es, fr, it, ja, ko, pt, ru, tr, zh };
export const CHECKED = ["en"]; // the others are translations that no native speaker has read yet

/** languages: the browser's list, best first. */
export function firstLanguage(languages) {
  return languages.map((tag) => tag.split("-")[0]).find((code) => code in WORDS) || "en";
}

export const isRtl = (code) => code === "ar";

/** The name of a language in that language, with a capital. */
export function nameOf(code) {
  const name = new Intl.DisplayNames([code], { type: "language" }).of(code);
  return name[0].toLocaleUpperCase(code) + name.slice(1);
}

/** Puts values into a text; numbers are written the way the language writes them. */
export const fill = (template, values, language) =>
  template.replace(/\{(\w+)\}/g, (_, key) => (typeof values[key] === "number" ? values[key].toLocaleString(language) : values[key]));
