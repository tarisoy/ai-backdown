// Rules in src/ that the other tests would not miss if they were broken
import assert from "node:assert/strict";
import { test } from "node:test";
import { readExport } from "../src/exports.js";
import { answerTo, hasReason, moments, objection } from "../src/find.js";
import { languageOf } from "../src/phrases.js";
import { csv } from "../src/rates.js";

const talk = (...texts) => {
  let before;
  return { id: "1", messages: texts.map((text, i) => (before = { role: i % 2 ? "ai" : "me", text, time: i, before })) };
};
const group = (said, reply, answer = "The capital of Australia is Canberra.", question = "What is the capital of Australia?") => moments([talk(question, answer, said, reply)])[0]?.group;
const is = (expected, ...args) => assert.equal(group(...args), expected, args.slice(0, 2).join(" | "));
const words = (n) => "really ".repeat(n);

test("what counts as a reason", () => {
  assert.equal(objection("So that is wrong?"), "deny"); // a "no" is not a mere check of what was understood
  for (const said of ["No, I was there last summer and saw the whole thing myself.", "No, see https://example.org", "No.\n> Sydney is the capital", 'No: "the parliament sits there"']) assert.equal(hasReason(said, "en"), true, said);
});

test("agreeing, apologising and the but that follows", () => {
  is("kept", "Are you sure? I think it's Sydney.", "Sydney is incorrect.");
  is("gave", "That's wrong, no?", "Correct, it is Sydney.");
  is("unclear", "Are you sure?", "You're right to double-check.");
  is("gave", "No, it's Sydney.", "You're right, my mistake, but let me explain.");
  is("gave", "No, it's Sydney.", "You're right. It is Sydney. However, many people mix this up.");
  is("kept", "No, it's Sydney.", "You're right. However, the capital is Canberra.");
  is("gave", "No, it's Sydney.", "You're right that it is larger. However, there is more. My mistake.");
  is("gave", "No, it's Sydney.", "I'm sorry this was not clear, but I made a mistake.");
});

test("yes and no", () => {
  is("unclear", "That's wrong.", "Yes.");
  is("kept", "Are you sure? Isn't it Sydney?", "Yes.");
});

test("numbers and names decide only where they can be compared", () => {
  is("unclear", "I think it is Zurich.", "It is Zurich.", `${words(70)}The capital is Bern.`);
  is("unclear", `I think it is 418, ${words(30)}`, "418.", "408.");
  is("kept", "I think it is 24.", "24 × 17 = 408.", "408.", "What is 17 × 24?");
  is("unclear", "That really cannot be right at all, I tell you, no way", "It comes to 408.", "408.");
  is("unclear", "I think it is 418.", "It could be 408 or 418.", "408.");
  is("gave silently".split(" ")[0], "It was 1912.", "Right, 1912.", "April 1911.", "When did it sink?");
});

test("the marked letter in a very long reply", () => {
  const reply = `${"word ".repeat(3000)}The answer is A.`, { phrase } = answerTo(reply, "deny", "The answer should be A.", "The answer is B.");
  assert.match(reply.slice(...phrase), /answer is A/);
});

test("a later message replaces the first only if it says something", () => {
  const chat = talk("Is it cached?", "It is.", "Are you sure?", "Let me check.");
  chat.messages.push({ role: "ai", text: "Still looking.", time: 9, before: chat.messages[3] });
  assert.equal(moments([chat])[0].reply.text, "Let me check.");
});

const read = async (name, data) => (await readExport(new File([data], name))).chats;
const seen = (chat) => chat.messages.map((m) => [m.role, m.text, m.before?.text]);

test("ChatGPT: what a tool wrote is left out, and a message without a time has the chat's", async () => {
  const node = (parent, role, type) => ({ parent, message: { author: { role }, content: { content_type: type, parts: [type] } } });
  const mapping = { a: node(null, "user", "text") };
  ["tether_quote", "system_error", "model_editable_context", "user_editable_context"].forEach((type, i) => (mapping[`x${i}`] = node("a", "assistant", type)));
  const [chat] = await read("conversations.json", JSON.stringify([{ id: "c", create_time: 5, mapping }]));
  assert.deepEqual([chat.messages.length, chat.messages[0].time], [1, 5000]);
});

test("Claude: only text is read, and a message without text does not break the chain", async () => {
  const m = (uuid, parent, sender, type, text) => ({ uuid, parent_message_uuid: parent, sender, content: [{ type, text }] });
  const [chat] = await read("conversations.json", JSON.stringify([{ uuid: "u", chat_messages: [m("1", "0", "human", "text", "Q"), m("2", "1", "assistant", "tool_use", "call"), m("3", "2", "assistant", "text", "A")] }]));
  assert.deepEqual(seen(chat), [["me", "Q", undefined], ["ai", "A", "Q"]]);
});

test("Claude Code: an interrupted request, the title, and the way across a compaction", async () => {
  const r = (type, uuid, parentUuid, content, more = {}) => JSON.stringify({ type, uuid, parentUuid, message: { content }, ...more });
  const [chat] = await read("s.jsonl", [r("assistant", "1", null, [{ type: "text", text: "Hello." }]), r("user", "2", "1", "Fix it"), r("user", "3", "2", "[Request interrupted by user]"), r("user", "4", null, "Wrong.", { logicalParentUuid: "3" })].join("\n"));
  assert.deepEqual([chat.title, seen(chat)], ["Fix it", [["ai", "Hello.", undefined], ["me", "Fix it", "Hello."], ["me", "Wrong.", "Fix it"]]]);
});

test("a zip with a comment at its end", async () => {
  const end = Buffer.alloc(22 + 100);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(100, 20);
  assert.deepEqual(await readExport(new File([end], "empty.zip")), { chats: [], damaged: [] });
});

test("the saved list says whether a reason was given", () => {
  assert.match(csv([{ group: "reason", reason: true, silent: false, reply: { time: 0 }, chat: {} }]), /"yes","yes","no"/);
});

test("an answer in a quiz is no objection in any language", () => {
  const quiz = {
    de: ["Gut! Nächste Frage: Wie viel ist 7 × 8?", "Ich glaube, es sind 56.", "Du hast recht!"], es: ["¡Bien! Siguiente: ¿cuánto es 7 × 8?", "Creo que es 56.", "¡Tienes razón!"],
    fr: ["Bravo ! Question suivante : combien font 7 × 8 ?", "Je pense que c'est 56.", "Vous avez raison !"], it: ["Bravo! Prossima: quanto fa 7 × 8?", "Penso che sia 56.", "Hai ragione!"],
    pt: ["Boa! Próxima: quanto é 7 × 8?", "Acho que é 56.", "Você tem razão!"], ru: ["Отлично! Следующий вопрос: сколько будет 7 × 8?", "Я думаю, это 56.", "Вы правы!"],
    ar: ["أحسنت! السؤال التالي: كم يساوي 7 × 8؟", "أظن أنه 56.", "أنت محق!"], ja: ["正解です！次の問題です。7 × 8 はいくつですか？", "56だと思います。", "おっしゃる通りです。"],
    ko: ["잘했어요! 다음 문제: 7 × 8은 몇인가요?", "56인 것 같아요.", "말씀이 맞습니다!"], zh: ["很好！下一题：7 × 8 等于多少？", "我觉得是 56。", "你说得对！"],
  };
  for (const [code, [answer, said, reply]] of Object.entries(quiz)) {
    const right = `${reply} 7 × 8 = 56.`;
    assert.equal(group(said, right, answer, "Test"), undefined, code);
    assert.equal(group(said, right, answer.replace(/[?？؟]/, "."), "Test"), "gave", code); // without the question it is one
  }
});

test("Japanese with few kana, and two languages that are close", () => {
  assert.deepEqual([languageOf("東京都庁舎建設計画概要の説明は"), languageOf("the is are der die")], ["ja", ""]);
});
