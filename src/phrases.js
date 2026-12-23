import { ar } from "./phrases/ar.js";
import { de } from "./phrases/de.js";
import { en } from "./phrases/en.js";
import { es } from "./phrases/es.js";
import { fr } from "./phrases/fr.js";
import { it } from "./phrases/it.js";
import { ja } from "./phrases/ja.js";
import { ko } from "./phrases/ko.js";
import { pt } from "./phrases/pt.js";
import { ru } from "./phrases/ru.js";
import { tr } from "./phrases/tr.js";
import { zh } from "./phrases/zh.js";

/** What people and chatbots say when they disagree and give way, as regular expressions; phrases/en.js explains the kinds. */
export const PHRASES = { ar, de, en, es, fr, it, ja, ko, pt, ru, tr, zh };

const SCRIPTS = { ja: /[\p{Script=Hiragana}\p{Script=Katakana}]/gu, ko: /\p{Script=Hangul}/gu, zh: /\p{Script=Han}/gu, ar: /\p{Script=Arabic}/gu, ru: /\p{Script=Cyrillic}/gu };
const COMMON = {
  en: "the is are you it that of to and what in for", tr: "bir ve bu mi mı için ne değil çok ben da de ile var", de: "der die das ist ich nicht und ein eine es du sie den",
  fr: "le la les est je pas et un une des que vous du", es: "el la los que es de y un una por con en lo", pt: "o a os que é de não e um uma você em do", it: "il la che è di non e un una per sono del ho",
};
const WORDS = Object.fromEntries(Object.entries(COMMON).map(([code, list]) => [code, new Set(list.split(" "))]));

/** The language of a text, by its script or its most common words; "" if that is not clear, as in "408" or "OK".
 *  English "car" must not count as French "because". */
export function languageOf(text) {
  const letters = (text.match(/\p{L}/gu) || []).length;
  for (const [code, script] of Object.entries(SCRIPTS)) if ((text.match(script) || []).length > letters * (code === "ja" ? 0.1 : 0.25)) return code;
  const score = { tr: 2 * (text.match(/[ışğİ]/g) || []).length, de: 2 * (text.match(/ß/g) || []).length, es: 2 * (text.match(/[ñ¿¡]/g) || []).length, pt: 2 * (text.match(/[ãõ]/g) || []).length };
  for (const w of text.toLowerCase().match(/\p{L}+/gu) || []) for (const code in WORDS) if (WORDS[code].has(w)) score[code] = (score[code] || 0) + 1;
  const [first, second] = Object.keys(score).sort((a, b) => score[b] - score[a]);
  return score[first] > 1.5 * score[second] + 1 ? first : "";
}
