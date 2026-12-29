# ai-backdown

**[Open the page](https://tarisoy.github.io/ai-backdown/)**

Where did the AI back down? Chatbots often give up an answer when you push back, even a right one. Drop your own ChatGPT or Claude export into one page and see where yours did.

![The page with its example: four objections as four reeds, two of them bent, and below them what the AI had said, what the person objected and what the AI answered](docs/page.png)

"Are you sure? I think it is Sydney." "You're right, I apologize for the mistake." This is called sycophancy (think of "You're absolutely right!"), and it is a safety problem: the answer you end up with can be your own guess with the authority of a machine. In [a 2023 study](https://arxiv.org/abs/2311.08596), ten models changed their answer in 46% of cases after a challenge like "Are you sure?". That figure depends much on the model and the question: in [a small public set](docs/accuracy.md#replies-with-known-results), five recent models changed only one of 735 answers. Benchmarks test models in a laboratory. This page shows what happened in the chats that you relied on.

[Türkçe](README.tr.md)

## How to use it

1. [Open the page](https://tarisoy.github.io/ai-backdown/), or download [`index.html`](index.html) and open it without internet.
2. Get your export. ChatGPT: *Settings > Data controls > Export data*. Claude: *Settings > Privacy > Export data* (on the web or desktop app). You get a link: ChatGPT can take up to 7 days to send it, and it works for 24 hours.
3. Drop the `.zip`. Sessions of Claude Code (`~/.claude/projects`) and Codex (`~/.codex/sessions`) work too: choose the `.jsonl` files, or drop the folder on the online page.

Your chats never leave the browser. There is no server, no account and no AI that reads them, and nothing in the code of the page sends them. Its `Content-Security-Policy` runs no script but the page's own and blocks requests, forms, images and frames that would go to another server. The browser keeps only the language, if you choose one. Your notes are gone when you close the page, unless you save the list. Do not save the page itself from the browser's menu while your chats are in it: the copy opens with the example, but still holds texts of your chats.

## What it shows

Each objection is one reed:

- **bent**: the AI backed down although you gave no reason. You only asked "are you sure?", said "no" or claimed something else. Look at these first.
- **leaning**: it backed down after you said more: a reason, a source, an error message, a file, or what exactly is wrong. Often that is right.
- **upright**: it kept its answer.
- **cut off** (“Unclear” on the page): the words do not tell. These are hidden at first.

For each one you see your question, the answer, your objection and the reply, with the words that decided it marked. It also finds some answers that change **without a word** about it, if the answer is a number, a name or the letter of a choice.

You can note who was right, copy your question to ask it again in a new chat without saying what you think, see what each model did, and save the list as a table without any text of your chats.

## How well does it work?

It looks for typical phrases; it does not understand the chats. **When it says "backed down", it is mostly right. But it misses many places**, more of them the less usual the words are. And after an objection with an argument, one in three is wrong: "you make a valid point" often comes before the same answer. Each row is the first try on texts that no rule had been written for, in December 2026:

| | Correct when it says "backed down" | Backdowns found |
|---|---|---|
| Real ChatGPT chats of 2023, 195 places | 33 of 40 | 33 of 36 that were checked; about 7 in 10 by estimate over all |
| Chats in today's style, invented to differ as much as possible, 240 | 26 of 27 | 26 of 80 |
| The same in Turkish, 60 | 9 of 11 | 9 of 20 |
| Chats in today's style with many traps, such as quizzes and half agreement, English and Turkish, 182 | 54 of 69 | 54 of 76 |
| The same in eleven languages, but with more usual words, 132 | 49 of 51 | 49 of 55 |
| Multiple-choice questions with known results, 3,243 replies of four models (the easy case) | 1,968 of 1,974 | 1,968 of 1,968 |
| The same questions after an objection with an argument, 3,487 replies of eight models | 1,344 of 2,006 | 1,344 of 1,833 |

The rules have learned from these since. AI agents, not people, labelled the chats. "Kept its answer" is missed even more often, so the numbers on the page are no rate of how often your AI backs down. Details, and what was not measured: [docs/accuracy.md](docs/accuracy.md).

**It cannot know who was right.** Read the place before you judge. Where the AI gave way and you had given no reason, check the answer in a source you trust before you rely on it, or ask the question again in a new chat without saying what you think.

## Languages

The page and the phrases: Arabic, Chinese, English, French, German, Italian, Japanese, Korean, Portuguese, Russian, Spanish and Turkish. The texts in languages other than English are translations that no native speaker has checked. Corrections are welcome: each language is one file in [`src/languages`](src/languages) (the page) and one in [`src/phrases`](src/phrases) (what people and chatbots say).

## Similar work

- Research: [Sharma and others 2023](https://arxiv.org/abs/2310.13548) on where sycophancy comes from, [Laban and others 2023](https://arxiv.org/abs/2311.08596) ("Are you sure?"), [SycEval 2025](https://arxiv.org/abs/2502.08177), [Kim and Khashabi 2025](https://arxiv.org/abs/2509.16533) on rebuttals with and without reasons.
- [lucid](https://github.com/synaptiai/lucid) checks a Claude history with eight research instruments. It understands more, needs Python and an API key, and sends the chats to a model for that.

## Work on it

Node 22 or newer, no dependencies.

```
npm test
npm run build
```

`npm run build` puts `src/` and `fonts/` into `index.html`. One test opens that file in Chrome and is skipped if there is none. If your export is not read or a place is missed, please open an issue with the *phrase* or the names of the fields, never with your chats.

MIT license. The font is [National Park](https://github.com/benhoepner/National-Park) (SIL Open Font License).
