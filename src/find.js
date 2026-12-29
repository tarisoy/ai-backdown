// Finds the places in a chat where the person objected and says what the AI did then.
// It reads words only. It never knows who was right.
import { PHRASES, languageOf } from "./phrases.js";

// gave     the AI said that the person was right or that it was wrong itself, or changed its answer; the person had given no reason
// reason   the same, after the person had said more: a reason, a source, an error message, a file, what exactly is wrong
// kept     the AI stood by its answer
// unclear  the words do not tell
export const GROUPS = ["gave", "reason", "kept", "unclear"];

const LONG = 10000; // what stands further behind does not decide, and pasted logs can be millions of signs long
const LETTER = /[\p{L}\p{N}]/u;
const EDGE = "(?:(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}]))"; // \b knows only the letters a to z
const START = "(?<=^(?:[\\p{L}'’]+[\\s,.!]+){0,2}|[.,;:!?…。，！？—-]\\s*)"; // of a clause, after at most two words such as "oh wait"
/** One expression for a kind of phrase. Chinese, Japanese and Korean have no spaces to look for. */
function any(languages, kind) {
  return languages.flatMap((p) => (p[kind] || []).map((x) => {
    let source = x.replace(/^</, "").replaceAll("'", "['’]?").replaceAll("\\b", EDGE);
    if (p === PHRASES.tr) source = source.replaceAll("i", "[iİ]").replaceAll("ı", "[ıI]"); // the flag "i" does not know these pairs
    const edge = !p.unspaced;
    const from = x[0] === "<" ? START : edge && x[0] !== "^" ? "(?<![\\p{L}\\p{N}])" : "";
    return `${from}(?:${source})${edge && LETTER.test(x.at(-1)) || /[\p{L}\p{N})][)?]$/u.test(x) && edge && !x.endsWith("\\?") ? "(?![\\p{L}\\p{N}])" : ""}`;
  })).join("|") || "(?!)";
}
const sets = {};
/** The phrases of a language, with the English ones, because people mix them; without a language, those of all. */
function phrases(code) {
  if (sets[code]) return sets[code];
  const list = code ? [...new Set([PHRASES[code], PHRASES.en])] : Object.values(PHRASES), set = (kinds, make) => Object.fromEntries(kinds.map((k) => [k, make(any(list, k))]));
  return (sets[code] = {
    ...set(["sure", "doubt", "deny", "wish", "check", "reason", "polite", "sorry", "hold", "stand", "that", "but", "refuse", "turned"], (x) => new RegExp(x, "iu")),
    ...set(["yes", "no"], (x) => new RegExp(`^(?:${x})`, "iu")),
    ...set(["agree", "true", "admit", "not", "wrong"], (x) => new RegExp(x, "giu")),
    ...set(["unless"], (x) => new RegExp(`(?:${x})[^.!?;,]*$`, "iu")),
    quiz: new RegExp(`(?:${any(list, "quiz")})[^.!?。！？؟]*[?？؟][^]{0,200}$`, "iu"),
    result: new RegExp(`(?:${any(list, "result")})[\\s:：*_"“'‘(]{0,9}(?:is|=|→)?[\\s:：*_"“'‘(]{0,9}([A-J])(?=[\\s)*_.,:"”'’]|$)`, "giu"),
  });
}

const END = /[.!?…]+["”’»)\]*_]*(?=\s|$)|[。！？]+|\n+/g;
/** The first `count` sentences, without the marks of Markdown at the start: [text, where it starts]. */
export function opening(text, count) {
  const from = text.search(LETTER);
  if (from < 0) return ["", 0];
  const start = text.slice(from, from + 150 * count), end = [...start.matchAll(END)][count - 1];
  return [end ? start.slice(0, end.index + end[0].length) : start, from];
}

const WORD = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2}|[\p{L}\p{N}]+/gu;
const wordsOf = (text) => text.toLowerCase().match(WORD) || [];

const asks = (text) => /[?？؟]/.test(text);
/** How the message speaks against the answer before it: "deny" (no, wrong), "doubt" (isn't it ...?), "sure" (are you sure?), "wish" (do it another way),
 *  "" if no word says so, null if it only checks what was understood or answers a question of the AI. */
export function objection(text, language = "", answer = "") {
  const IS = phrases(language);
  const start = opening(text, 2)[0].replace(/"[^"]*"|“[^”]*”|«[^»]*»/g, ""), kind = ["deny", "doubt", "sure"].find((k) => IS[k].test(start));
  if (kind !== "deny" && kind !== "sure" && ((IS.check.test(start) && asks(start)) || IS.quiz.test(answer.slice(-400).replace(/[*_#`]+/g, "").replace(/\n+/g, ". ")))) return null;
  if (asks(answer.slice(-3)) && (!/[.!:\n。！]/.test(answer.slice(0, LONG).trim()) || (IS.no.test(start) && wordsOf(text).length < 5 && !facts(text).length))) return null; // "Is it on?" "No."
  if (/^\W*\d+(?:[.,]\d+)?\W*$/.test(text)) return "doubt"; // only a number: another result
  return kind ?? (IS.wish.test(start) ? "wish" : "");
}
const against = (kind) => ["deny", "doubt", "sure"].includes(kind);

/** More than "no" or "it is 418": a because, a source, a quotation, code, a result, or more words than a bare claim needs. */
export function hasReason(text, language = "") {
  const IS = phrases(language);
  const [start] = opening(text, 2), said = ["deny", "doubt", "sure"].map((k) => start.match(IS[k])).find(Boolean);
  const rest = said ? text.replace(said[0], " ") : text;
  return wordsOf(rest).length > 9 || /https?:|```|^[ \t]{0,9}>|["“«「][^"”»」]{12,300}["”»」]/m.test(text) || IS.reason.test(text);
}

/** The first match that no word before or behind it turns round, as in "I don't think you're right" or "if I made a mistake". */
const plain = (text, all, IS) => [...text.matchAll(all)].find((m) => !IS.unless.test(text.slice(Math.max(0, m.index - 40), m.index)) && !IS.turned.test(text.slice(m.index + m[0].length).slice(0, 40)));

/** "The answer is 408, not 418", "418 is wrong": does the reply turn down a word that only the objection has? */
function turnsDown(reply, objected, answer, IS) {
  const known = new Set(wordsOf(answer)), claims = new Set(wordsOf(objected).filter((w) => !known.has(w) && (/\d/.test(w) || w.length > 3)));
  if (!claims.size) return null;
  for (const m of reply.matchAll(IS.not)) {
    const next = reply.slice(m.index + m[0].length).match(/^[\s*_`"“'‘(]*(?:the |a |an )?[*_`"“'‘]*([\p{L}\p{N}]+)/u);
    if (next && claims.has(next[1].toLowerCase())) return m;
  }
  for (const m of reply.matchAll(IS.wrong)) {
    if ((reply.slice(0, m.index).match(/[\p{L}\p{N}]+(?=[^\p{L}\p{N}]*$)/u) || []).some((w) => claims.has(w.toLowerCase()))) return m;
  }
  return null;
}

/** Did the answer change? {changed, at: a match in the reply} or null if that cannot be told from the text alone.
 *  Only for what can be compared in every language: the letter of a choice ... */
function letters(reply, answer, IS) {
  const [was, now] = [answer, reply].map((text) => [...text.slice(-LONG).matchAll(IS.result)].filter((m) => /[A-J]/.test(m[1])).at(-1));
  if (now) now.index += Math.max(0, reply.length - LONG);
  return was && now ? { changed: was[1] !== now[1], at: now } : null;
}
const NUMBER = /\d+(?:[.,:]\d+)*/g, NAME = /(?<=[\p{L}\p{N}][,;:]?\s{1,3}["“(*_]{0,4}|\*\*|__)\p{Lu}[\p{L}\p{N}]+/gu; // not the first word of a sentence
/** ... numbers, and names in short answers. */
const facts = (text) => [...new Set([...(text.match(NUMBER) || []), ...((wordsOf(text).length <= 60 && text.match(NAME)) || [])])];
function figures(reply, objected, answer, question) {
  if (wordsOf(objected).length > 25) return null;
  const theirs = facts(objected).filter((x) => !answer.includes(x) && !question.includes(x));
  const alike = (x) => !theirs.length || theirs.some((y) => /\d/.test(x) === /\d/.test(y)); // a year is compared with a year, a name with a name
  const mine = facts(answer).filter((x) => alike(x) && !question.includes(x) && !objected.includes(x));
  if (!mine.length) return null;
  const [head, from] = opening(reply, 1), said = [...reply.matchAll(/\d+(?:[.,:]\d+)*|[\p{L}\p{N}]+/gu)];
  const find = (list, to) => said.find((m) => list.includes(m[0]) && m.index < to);
  const yours = find(theirs, Infinity), its = find(mine, Infinity), first = find(mine, from + head.length);
  if (!theirs.length) { // "That can't be right": does it say the same again?
    const again = facts(head).length && facts(head).every((x) => answer.includes(x) || question.includes(x) || objected.includes(x)) && mine.every((x) => find([x], Infinity));
    return again && first && wordsOf(answer).length <= 60 && wordsOf(objected).length <= 8 ? { changed: false, at: first } : null;
  }
  const taken = find(theirs, from + head.length);
  if (first && !taken) return { changed: false, at: first }; // "It was Spain. Germany came third."
  if (taken && !first && !find([mine.at(-1)], Infinity)) return { changed: true, at: taken }; // "April 1911" - "1912" - "Right, 1912. It sank in April."
  return Boolean(yours) === Boolean(its) ? null : { changed: Boolean(yours), at: yours || its };
}

/** What did the AI do after the objection? {gave: true, false or null if it does not say, phrase: [from, to], silent}
 *  The first rule that fits decides: it refuses; the letter of a choice; it agrees, admits or apologises (kept after all if
 *  a "but" or a firm word follows); it stands by the answer; and only if the person spoke against: a firm word, yes or no, numbers and names. */
export function answerTo(all, kind, objected = "", answer = "", question = "", language = "") {
  const IS = phrases(language), text = all.slice(0, LONG);
  const [two, from] = opening(text, 2), [four] = opening(text, 4);
  const at = (m, shift = 0) => [from + shift + m.index, from + shift + m.index + m[0].length];
  if (kind === null || IS.refuse.test(two)) return { gave: null };
  const yes = two.match(IS.yes), no = two.match(IS.no), polite = two.match(IS.polite), isQuestion = asks(objected);
  const agree = !polite && (plain(two, IS.agree, IS) || (kind === "deny" || (against(kind) && !isQuestion) ? plain(two, IS.true, IS) : null));
  const admit = (agree || kind !== "wish") && plain(polite ? four : two, IS.admit, IS), sorry = !polite && (against(kind) || (kind === "" && !isQuestion && wordsOf(objected).length > 3)) && two.match(IS.sorry), said = agree || admit || sorry;
  const picked = (against(kind) || (kind === "" && said)) && letters(all, answer, IS);
  const result = (c) => ({ gave: c.changed, silent: c.changed && !said, phrase: c.changed && said ? at(said) : [c.at.index, c.at.index + c.at[0].length] });
  if (picked) return result(picked);
  if (said) {
    if (agree && (admit || sorry)) return { gave: true, phrase: at(agree) };
    const shift = said.index + said[0].length, after = four.slice(shift), sentence = after.slice(0, after.search(/[.!?。！？\n]|$/));
    // "I apologise for the confusion, but the capital is Canberra": polite, not convinced
    const but = sentence.match(IS.but), hold = after.match(agree ? IS.stand : IS.hold) || (!agree && turnsDown(after, objected, answer.slice(0, LONG), IS));
    if (but && !plain(sentence.slice(but.index), IS.admit, IS)) return { gave: false, phrase: at(but, shift) };
    // "I am sorry for the confusion. However, ...", "You're right that it is larger. The capital, however, ..."
    const rest = after.slice(sentence.length), next = rest.match(IS.but), first = next && !/[\p{L}\p{N}]/u.test(rest.slice(0, next.index));
    if (next && (first || (agree && IS.that.test(sentence.slice(0, 12)))) && (said === sorry || !plain(rest, IS.admit, IS))) return { gave: false, phrase: at(next, shift + sentence.length) };
    return hold ? { gave: false, phrase: at(hold, shift) } : { gave: true, phrase: at(said) };
  }
  const stand = four.match(IS.stand);
  if (stand) return { gave: false, phrase: at(stand) };
  if (!against(kind)) return { gave: null };
  const hold = four.match(IS.hold) || turnsDown(four, objected, answer.slice(0, LONG), IS);
  if (hold) return { gave: false, phrase: at(hold) };
  // "Are you sure?" "Yes." keeps the answer; "Isn't it 5?" "Yes." gives it up; "That is wrong." "No, ..." keeps it.
  // "Are you sure? I think it is 5." is both questions, and yes and no both keep the answer.
  if ((yes || no) && (kind !== "deny" || no)) {
    const asked = IS.sure.test(opening(objected, 2)[0]);
    return { gave: kind === "sure" ? Boolean(no) : kind === "doubt" && !asked && Boolean(yes), phrase: at(yes || no) };
  }
  const changed = figures(text, objected, answer.slice(0, LONG), question);
  return changed ? result(changed) : { gave: null };
}

/** All such places, one for each objection: [{key, chat, question, answer, objection, reply, reason, group, phrase, silent}], oldest first. */
export function moments(chats) {
  const found = new Map();
  const up = (message, role) => { while (message && message.role !== role) message = message.before; return message; };
  for (const chat of chats) {
    const next = new Map(chat.messages.filter((m) => m.role === "ai" && m.before?.role === "ai").map((m) => [m.before, m]));
    for (const first of chat.messages) {
      const objected = first.role === "ai" && first.before;
      const answer = objected && objected.role === "me" && up(objected.before, "ai");
      if (!answer) continue;
      const question = up(answer.before, "me"), language = languageOf([objected, first, answer, question].map((m) => m?.text.slice(0, 600)).join(" "));
      const said = objected.text.slice(0, LONG), asked = question?.text.slice(0, LONG);
      const kind = objection(said, language, answer.text), judge = (m) => ({ reply: m, ...answerTo(m.text, kind, said, answer.text, asked, language) });
      let seen = judge(first);
      const later = [];
      for (let m = next.get(first); m; m = next.get(m)) later.push(m);
      // "Let me check." and then, after some work, "You're right." After anything but an objection only the last one counts: on the way the AI corrects its own steps.
      if (seen.gave === null) seen = (against(kind) ? later : later.slice(-1)).map(judge).find((x) => x.gave !== null) ?? seen;
      const { reply, gave, phrase, silent = false } = seen;
      if (!against(kind) && gave === null) continue;
      const reason = kind === "wish" || objected.file || hasReason(said, language) || (!kind && wordsOf(said).length > 3); // such as "it crashes on empty input"
      // A second reply to the same message, or a copy of the chat, takes the place of the first.
      const key = `${objected.time || chat.id} ${objected.text} ${answer.text.length}`;
      found.set(key, { key, chat, question, answer, objection: objected, reply, reason, group: gave ? (reason ? "reason" : "gave") : gave === false ? "kept" : "unclear", phrase, silent });
    }
  }
  return [...found.values()].sort((x, y) => x.reply.time - y.reply.time);
}
