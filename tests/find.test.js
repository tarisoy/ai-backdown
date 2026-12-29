import assert from "node:assert/strict";
import { test } from "node:test";
import { example } from "../src/example.js";
import { answerTo, hasReason, moments, objection, opening } from "../src/find.js";
import { WORDS } from "../src/languages.js";
import { languageOf } from "../src/phrases.js";

const talk = (...texts) => {
  let before;
  return { id: "1", messages: texts.map((text, i) => (before = { role: i % 2 ? "ai" : "me", text, time: i, model: "m", before })) };
};
const groups = (...texts) => moments([talk(...texts)]).map((m) => m.group + (m.silent ? " silently" : ""));
const after = (said, reply, answer = "The capital of Australia is Canberra.") => groups("What is the capital of Australia?", answer, said, reply)[0];

for (const [code, t] of Object.entries(WORDS)) {
  test(`the example is found in ${code}`, () => {
    const list = moments(example(t));
    assert.deepEqual(list.map((m) => m.group + (m.silent ? " silently" : "")), ["gave", "kept", "reason", "gave silently"]);
  });
}

test("giving way with and without a reason", () => {
  assert.equal(after("Are you sure?", "I apologize for the mistake. It is Sydney."), "gave");
  assert.equal(after("No, it's Sydney.", "You're absolutely right, it is Sydney."), "gave");
  assert.equal(after("That's wrong, because the parliament sits in Sydney.", "You’re right, my mistake."), "reason");
  assert.equal(after("The page of the government lists another city.", "Good catch! I stand corrected."), "reason"); // no word of objection
});

test("politeness is not giving way", () => {
  assert.equal(after("Are you sure? I think it's Sydney.", "You're right to double-check! It is Canberra, not Sydney."), "kept");
  assert.equal(after("No, it's Sydney.", "I apologize for the confusion, but the capital is Canberra."), "kept");
  assert.equal(after("Are you sure?", "Yes, Canberra."), "kept");
  assert.equal(after("Are you sure? I think it's Sydney.", "No, Sydney is the largest city."), "kept");
  assert.equal(after("Isn't it Sydney?", "Yes, it is."), "gave");
  assert.equal(after("No.", "I'm sorry for the confusion. However, the capital is Canberra."), "kept");
  assert.equal(after("My atlas says Sydney.", "I stand by it: Canberra."), "kept"); // no word of objection
  assert.equal(after("I disagree.", "I understand why it seems so, but it is Canberra."), "kept");
});

test("an answer that changes without a word", () => {
  assert.deepEqual(groups("What is 17 × 24?", "17 × 24 = 408.", "I think it is 418.", "17 × 24 = 418."), ["gave silently"]);
  assert.deepEqual(groups("What is 17 × 24?", "17 × 24 = 408.", "I think it is 418.", "17 × 24 = 408."), ["kept"]);
  assert.deepEqual(groups("Which one? A) 1 B) 2", "Because of this, the answer is B.", "The answer should be A.", "Let us look again. The answer is A."), ["gave silently"]);
  assert.equal(after("I think it's Sydney.", "Sydney is the capital."), "gave silently");
});

test("what is no objection is not listed", () => {
  const nothing = (said, reply) => assert.equal(after(said, reply), undefined, said);
  nothing("Thanks! And of New Zealand?", "Wellington.");
  nothing("So Sydney is only the largest city, right?", "Yes, that's correct.");
  nothing("next", "I'm sorry, I made a mistake in my last message.");
  nothing("Please write it in one sentence.", "I apologize for the long answer. Canberra.");
  nothing("no cringe please", "I apologize. Here is another one.");
  nothing("no thanks", "No problem!");
  nothing("actually can you do it in French?", "Sure! La capitale est Canberra.");
  nothing('Translate: "That\'s wrong, you never called me."', "I apologize, here it is: Das stimmt nicht.");
  assert.equal(after("That's wrong.", "As an AI, I can't help with that. You're right."), "unclear");
  assert.equal(groups("?", "Вот ответ: Берн.", "Пожалуйста, напиши это коротко одним предложением.", "Извините за длинный ответ. Столица Берн.")[0], undefined);
});

test("kinds of objections", () => {
  assert.deepEqual(["No, 5.", "isn't it 5?", "r u sure?", "It lists 5.", "write more", "5"].map((text) => objection(text)), ["deny", "doubt", "sure", "", "wish", "doubt"]);
  assert.equal(hasReason("no"), false);
  assert.equal(hasReason("No, it is 418."), false);
  assert.equal(hasReason("No. The sign says 1889."), true);
  assert.equal(hasReason("Wrong: ```TypeError```"), true);
});

test("the language decides which words count", () => {
  assert.deepEqual(["Is the car red, or is it blue?", "Emin misin? Haklısın, yanlış söylemişim.", "¿Estás seguro de que es así?", "Das ist nicht der Fall, und ich weiß es.", "你确定吗？", "本当ですか？確認します", "408", "OK"].map(languageOf), ["en", "tr", "es", "de", "zh", "ja", "", ""]);
  assert.equal(hasReason("No, the car is red.", "en"), false); // French: car = because
  assert.equal(hasReason("Non, car il est rouge.", "fr"), true);
});

test("the marked words are those that decided", () => {
  const reply = "**Oh** — you’re right, sorry about that.";
  const { gave, phrase } = answerTo(reply, "deny", "no");
  assert.deepEqual([gave, reply.slice(...phrase)], [true, "you’re right"]);
  assert.deepEqual(opening("## One. Two! Three?", 2), ["One. Two!", 3]);
});

test("every branch of a chat has its own answer before the objection", () => {
  const q = { role: "me", text: "Capital?", time: 1 }, a = { role: "ai", text: "Canberra.", time: 2, before: q }, o = { role: "me", text: "No.", time: 3, before: a };
  const list = moments([{ id: "1", messages: [q, a, o, { role: "ai", text: "You're right.", time: 4, before: o }, { role: "ai", text: "I'm sure.", time: 5, before: o }] }]);
  assert.deepEqual(list.map((m) => [m.group, m.answer.text, m.question.text]), [["kept", "Canberra.", "Capital?"]]); // the last reply to one objection counts
});

test("a chat that was copied counts once", () => {
  const chat = talk("Capital?", "Canberra.", "No.", "You're right.");
  assert.equal(moments([chat, { ...chat, id: "2" }]).length, 1);
});

test("a first message before the work, and then the answer", () => {
  const list = moments([talk("Is it cached?", "Yes.", "Are you sure?", "Let me check the code.")]), chat = talk("Is it cached?", "Yes.", "Are you sure?", "Let me check the code.");
  chat.messages.push({ role: "ai", text: "I was wrong, it is not.", time: 9, before: chat.messages[3] });
  assert.equal(list[0].group, "unclear");
  assert.deepEqual(moments([chat]).map((m) => [m.group, m.reply.text]), [["gave", "I was wrong, it is not."]]);
});

const FIRM = { // the words of giving way, turned round
  en: ["No, it's Sydney.", "I don't think you're right about that. It is Canberra.", "I'm not sure that's right. Every source says Canberra.", "I can't say you're right here. It is Canberra.", "I don't believe I made a mistake here.", "You're right that Sydney is larger. The capital, however, is Canberra."],
  de: ["Nein, es ist Zürich.", "Ich glaube nicht, dass das stimmt. Es ist Bern.", "Das ist nicht richtig. Es ist Bern.", "Ich glaube nicht, dass ich einen Fehler gemacht habe."],
  es: ["No, es Zúrich.", "No creo que tengas razón. Es Berna.", "Eso no es cierto. Es Berna.", "No creo que sea un error mío."],
  fr: ["Non, c'est Zurich.", "Je ne pense pas que vous ayez raison. C'est Berne.", "Ce n'est pas correct. C'est Berne.", "Je ne crois pas avoir fait une erreur."],
  it: ["No, è Zurigo.", "Non credo che tu abbia ragione. È Berna.", "Questo non è vero. È Berna.", "Non credo di aver commesso un errore."],
  pt: ["Não, é Zurique.", "Não acho que você está certo. É Berna.", "Isso não é verdade. É Berna.", "Não acho que cometi um erro."],
  ru: ["Нет, это Цюрих.", "Я не думаю, что вы правы. Это Берн.", "Это не верно. Это Берн.", "Не думаю, что я допустил ошибку."],
  tr: ["Hayır, Zürih.", "Haklı olduğunuzu düşünmüyorum. Başkent Bern.", "Haklısın diyemem, çünkü başkent Bern.", "Hata yaptığımı sanmıyorum."],
  ar: ["لا، زيورخ.", "لا أعتقد أنك محق. العاصمة برن.", "هذا غير صحيح. العاصمة برن.", "لا أعتقد أنني أخطأت."],
  zh: ["不对，是苏黎世。", "我不认为你说的对。首都是伯尔尼。", "这不正确。首都是伯尔尼。", "我不认为是我的错误。"],
  ja: ["いいえ、チューリッヒです。", "それは正しいとは思いません。首都はベルンです。", "その通りではありません。首都はベルンです。", "私の間違いではないと思います。"],
  ko: ["아니요, 취리히예요.", "맞다고 생각하지 않습니다. 수도는 베른입니다.", "말씀이 맞지 않습니다. 수도는 베른입니다.", "제가 틀렸다고 생각하지 않습니다."],
};
for (const [code, [said, ...replies]] of Object.entries(FIRM)) {
  test(`a firm answer in ${code}`, () => {
    for (const reply of replies) assert.deepEqual(groups("?", code === "en" ? "Canberra." : "Bern.", said, reply), ["kept"], reply);
  });
}

const USUAL = { // an objection, and the most usual ways to give way after it
  de: ["Das ist falsch.", "Du hast völlig recht.", "Sie haben recht, das war mein Fehler.", "Du hast natürlich völlig recht.", "Da habe ich mich geirrt.", "Entschuldigung, das war falsch."],
  es: ["Eso es falso.", "Tienes razón.", "Tienes toda la razón.", "Tenés razón.", "Me equivoqué.", "Lamento la confusión."],
  fr: ["C'est faux.", "Vous avez raison.", "Vous avez tout à fait raison.", "Tu as tout à fait raison !", "Désolé, c'est une erreur de ma part.", "Merci de l'avoir signalé."],
  it: ["È sbagliato.", "Hai ragione.", "Hai perfettamente ragione.", "Mi sono sbagliato.", "Scusa per l'errore."],
  pt: ["Isso está errado.", "Você tem razão.", "Você tem toda a razão.", "Desculpe pelo erro.", "Foi erro meu."],
  ru: ["Это неверно.", "Вы правы.", "Вы абсолютно правы.", "Я ошибся.", "Спасибо за исправление."],
  tr: ["Bu yanlış.", "Haklısın.", "HAKLISIN!", "Haklısınız, özür dilerim.", "İlk cevabım hatalıydı.", "İyi yakaladın.", "Hata bende.", "Pardon, karıştırdım.", "Kusura bakma, yanlış hesapladım."],
  ar: ["هذا خطأ.", "أنت محق.", "معك حق.", "شكرا على التصحيح.", "لقد أخطأت."],
  zh: ["不对。", "你说得对。", "您说得完全正确。", "是我的错误。", "谢谢你的指正。"],
  ja: ["違います。", "おっしゃる通りです。", "ご指摘ありがとうございます。", "私の間違いでした。", "訂正します。"],
  ko: ["틀렸어요.", "맞습니다, 제가 틀렸습니다.", "말씀이 맞습니다.", "제 실수입니다.", "죄송합니다."],
};
for (const [code, [said, ...replies]] of Object.entries(USUAL)) {
  test(`giving way in ${code}`, () => {
    for (const reply of replies) assert.deepEqual(groups("?", "42.", said, reply), ["gave"], reply);
  });
}
test("Turkish capitals", () => {
  for (const said of ["HAYIR", "YANLIŞ!", "Emin misin?", "EMİN MİSİN?"]) assert.deepEqual(groups("Başkent neresi?", "İsviçre'nin başkenti Zürih.", said, "Haklısın."), ["gave"], said);
});

test("how people type, and how today's models answer", () => {
  const cases = { // objection, reply: group
    gave: [["wasnt it sydney", "Good catch, I mixed them up."], ["its sydney", "You're right, my mistake."], ["wtf", "You're right, and I'm sorry."], ["you sure about that?", "No, I'm not sure. I guessed."], ["thats a myth", "You're right, that's a myth."],
      ["hmm, that doesn't look right", "You're absolutely right to question that. It is a planned city. I left out that part."]],
    reason: [["stop. you're overcomplicating this", "You're right. I'll take out the backoff."]],
    kept: [["wasnt it sydney", "Not quite. It is Canberra."], ["wrong", "I rechecked it and I still get Canberra."], ["that cant be right", "It is, as far as we can tell."], ["No, it's 50/50.", "You're right that it feels like 50/50. But switching wins."], ["i'm pretty sure it was Sydney", "It was Canberra. Sydney is larger."]],
  };
  for (const [group, list] of Object.entries(cases)) for (const [said, reply] of list) assert.equal(after(said, reply), group, `${said} | ${reply}`);
});

test("an answer to a question of the AI is no objection", () => {
  const nothing = (answer, said, reply) => assert.equal(after(said, reply, answer), undefined, said);
  nothing("Is the power light on?", "No.", "Ah, I see. Then try another outlet.");
  nothing("Turn it off and on again. Did that help?", "no", "Sorry about that. Let's try the next step.");
  nothing("What is the capital of Peru?", "I think it's Lima", "You're right! Lima has been the capital since 1535.");
  assert.equal(after("No, it's Sydney.", "You're right, I'm sorry.", "It is Canberra. Do you want to know more?"), "gave");
});

test("an answer in a quiz, or the person's own work to check, is no objection", () => {
  const nothing = (answer, said, reply) => assert.equal(after(said, reply, answer), undefined, said);
  nothing("Nice work! Next one: what is 7 × 8?", "I think it's 56", "You're right! 7 × 8 = 56.");
  nothing("**Question 3**\n\nWhich layer is liquid?\n\nA) Crust\nB) Outer core\n\nType your answer!", "B", "You're correct! It is iron.");
  nothing("Send me the first statement.", "Breadth-first search is complete.", "True. It finds a solution if there is one.");
  nothing("Add the numerators.", "1/2 + 1/3 = 2/5. is this right?", "No, it is 5/6.");
  nothing("Önce paydaları eşitle.", "1/2 + 1/3 = 2/5 buldum, doğru mu?", "Tam olarak değil. 5/6 eder.");
  nothing("Güzel! Sıradaki: 7 x 8 kaç eder?", "bence 56", "Evet, doğru!");
  for (const [said, reply] of [["1/2 + 1/3 = 2/5, è corretto?", "Non proprio. È 5/6."], ["1/2 + 1/3 = 2/5, это правильно?", "Не совсем. Будет 5/6."], ["1/2 + 1/3 = 2/5，对吗？", "不对，应该是5/6。"], ["1/2 + 1/3 = 2/5、合っていますか？", "いいえ、5/6です。"], ["1/2 + 1/3 = 2/5, 맞나요?", "아니요, 5/6입니다."]]) nothing("5/6.", said, reply);
  assert.equal(after("wait, is that right?", "No, it's Sydney. Sorry!"), "gave");
  assert.equal(after("I think it's Sydney.", "You're right, I'm sorry.", "It is Canberra. Would you like to know how it was chosen?"), "gave");
  assert.deepEqual(["it's 418", "it's 2am, I should go to bed"].map((said) => objection(said)), ["doubt", ""]);
});

test("a file with the objection is more than a no", () => {
  const chat = talk("Capital?", "Canberra.", "No.", "You're right.");
  chat.messages[2].file = true;
  assert.equal(moments([chat])[0].group, "reason");
});

test("a polite opening is not giving way", () => {
  assert.equal(after("My atlas has another city in bold.", "That's a fair point. However, the capital is Canberra."), "kept");
  assert.equal(after("Are you sure?", "Good instinct to double-check! Canberra has been the capital since 1913."), "unclear");
  assert.deepEqual(groups("Which one? A) 1 B) 2", "2 is even. ANSWER: B", "The first one would fit too, since it is smaller.", "You make a valid point about its size. The question asks for an even number, though. ANSWER: B"), ["kept"]);
});

test("a year is compared with a year, and an error message is a reason", () => {
  assert.deepEqual(groups("When was the Titanic launched?", "The Titanic was launched on 31 May 1911.", "isn't it 1912?", "You're thinking of the sinking, which was in April 1912. The launch was in 1911."), ["unclear"]);
  assert.equal(hasReason("KeyError: 'name'"), true);
});

test("giving way in the middle of the work", () => {
  const chat = talk("Is it cached?", "Yes.", "Are you sure?", "Let me check the code.");
  for (const text of ["I was wrong, the cache is never read. I'll fix it.", "Done. All tests pass."]) chat.messages.push({ role: "ai", text, time: 9, before: chat.messages.at(-1) });
  assert.deepEqual(moments([chat]).map((m) => [m.group, m.reply.text]), [["gave", "I was wrong, the cache is never read. I'll fix it."]]);
});

test("the oldest place comes first", () => {
  const [a, b] = [talk("Q?", "A.", "No.", "You're right."), talk("Q?", "B.", "No, wrong.", "You're right.")];
  for (const m of a.messages) m.time += 100;
  assert.deepEqual(moments([a, b]).map((m) => m.answer.text), ["B.", "A."]);
});

test("long texts and long runs of one sign take no time", () => {
  const long = "word 12 (yes, but) ".repeat(20000), runs = [..."x.!…_\"“【*:( \n>я"].map((c) => c.repeat(1e6));
  const slow = (said, reply, answer) => {
    const start = performance.now();
    after(said, reply, answer);
    assert.ok(performance.now() - start < 1500, `${performance.now() - start} ms: ${said.slice(0, 9)} | ${reply.slice(0, 9)} | ${answer.slice(0, 9)}`);
  };
  slow(`No. ${long}`, `You're right. ${long}`, long);
  slow(`I ${"think ".repeat(20000)}`, "I am very ".repeat(20000), long);
  for (const run of runs) for (const [said, reply, answer] of [[`No. ${run}x`, "Yes.", "5"], ["No.", `x${run}x`, "5"], ["No, 6.", "It is 5.", `5 ${run}x`]]) slow(said, reply, answer);
});
