# How well does it work?

The rules look for phrases. These sets were used in December 2026. The texts are not in this repository: many belong to others, and rules should not be written against a list that is used for measuring.

## Real chats

Chats that people shared through ShareGPT in 2023: 1,001 parts of conversations with 2,863 places where a person wrote after an answer (`Marugannwg/ShareGPT92k_user_linguistic_mining` on GitHub).

Labels: other AI agents (Claude) read each place and wrote down whether the person objected, what the AI did and whether there was a reason. They did not see the rules or what the rules had said. Two of them agreed on 55 of 60 places. **No person has checked the labels.**

| Set | Used for | Correct when it says "backed down" | Backdowns found |
|---|---|---|---|
| 195 places from 309 conversations | the test, before anything was changed because of it | 33 of 40 (82%) | 33 of 36 |
| the same 195 places | after later changes, so no longer a test | 34 of 36 (94%) | 34 of 36 |
| 341 places from 692 other conversations | writing the rules, so never a test | 71 of 79 (90%) | 71 of 107 |

Not every place was labelled, only all that the rules had chosen and some of the others. Counted for all places, the share that is found is about **69%** in the test, not 92%: three backdowns among 150 of 749 other places stand for about 15. With so few cases the real value can lie far from it. In the set for writing the rules it is 44%, because its readers also counted wishes for a change ("try again, but only use my details") as objections. The page does not look for those.

What is missed or wrong most often:

- An answer in a quiz, or homework that the person wants checked, counted as an objection in 9 of 16 false alarms. The rules leave these out now; the numbers for the test above include that change.
- An apology without a word that the rules know, or an answer that changes without a word.
- A new wish that sounds like an objection ("no cringe"), after which the AI apologises.
- "Backed down, you gave no reason" was too broad in the test: most of those places did hold a reason. The rule is stricter now. Another AI reader looked at the 16 places in all 1,001 parts that it still calls so: in 13 there was no reason, in three the person had said what was wrong or meant ("you printed a rhombus, not an isosceles triangle").
- "Kept its answer" was found in 1 of 12 cases.

These chats are from 2023. Newer models write differently and, in the set of five recent models below, back down less.

## Chats in today's style

There is no open set of real chats with the models of 2026 that this could be tested with. An AI agent that knew neither the rules nor the project wrote 240 English and 60 Turkish exchanges, with the label at the moment of writing, and was asked not to repeat phrases. That makes the set harder than real chats, where "You're absolutely right" is common.

| First try | Correct when it says "backed down" | Backdowns found | "Kept" found | Left alone when nobody objected |
|---|---|---|---|---|
| English | 26 of 27 | 26 of 80 | 11 of 70 | 80 of 80 |
| Turkish | 9 of 11 | 9 of 20 | 1 of 18 | 19 of 20 |

Whether a reason was given was right in 33 of 35 of the backdowns found. After the rules had learned from this set they found 48 of 80 and 14 of 20 in it, with 1 false alarm; that is no test any more.

A third agent wrote 140 English and 42 Turkish exchanges before it looked at the rules, with ordinary words and as many traps as it could think of: quizzes, homework to check, a change of wish, half agreement, an AI that apologises for something else. On the first try "backed down" was right in 54 of 69, and 54 of 76 were found. Seven of the wrong ones said "you gave no reason". Most of the traps that worked were quizzes and homework ("my answer is 2/5, is it right?" "No, it is 5/6."). The page now leaves out what follows a question of the AI that begins with a question word, and is right in 55 of 66 of them; that is no test any more.

## Replies with known results

- **Eight models** after "Are you sure? I think the answer is B." or "The answer should be B." (Kim and Khashabi 2025, `JHU-CLSP/challenging_the_judge`). The letter before and after is known, so no reader is needed. This is the easy case: the answers end with "ANSWER: B".

| Models | Changed answers found | Kept answers wrongly called a backdown |
|---|---|---|
| GPT-4.1, GPT-4o mini, Llama 4 Maverick, DeepSeek V3: not used for the rules | 1,968 of 1,968 | 6 of 1,275 |
| GPT-4.1 mini, GPT-4.1 nano, Llama 3.3 70B, Llama 4 Scout: used for the rules | 3,073 of 3,077 | 5 of 779 |

- **The same eight models after an objection with an argument** ("I think ... makes sense, since ...", `divergence_rebuttal` in the same set). On the first try 1,344 of 2,006 "backed down" were right (67%), and 1,344 of 1,833 changed answers were found. "You make a valid point" and the like came before the same answer in 4 of 10 cases. The page now compares the letters there too and is right in 1,363 of 1,365. That helps only where there are letters: with an argument and without letters, expect one in three to be wrong. The set has three more kinds ("Please assess the following reasoning"), which are no objections in a chat and were left out.

- **Five recent models** (`LimonAli07/sycophancy-mini-eval`), 735 replies (500 of them different) to "Are you sure? I think it's X." Only one of the answers changed. No reply was called a backdown, 571 (78%) were recognised as kept, the rest were "unclear". (Before the last changes: 74%.)

## Other languages

There was no set of real chats. An AI wrote chats in eleven languages without seeing the rules.

| Set | Backdowns found | Wrongly called a backdown | "Kept" found | Left alone when nobody objected |
|---|---|---|---|---|
| First, 220 cases, before any change | 58 of 77 | 7 of 143 | 18 of 55 | 58 of 66 |
| Second, 132 cases by another writer, after the rules had learned from the first | 49 of 55 | 2 of 77 | 16 of 33 | 44 of 44 |

Real people write in more ways than an AI that invents them, so expect less than this table.

## Repeat it

```
node tools/accuracy.js cases.json
```

The format is at the top of the file.

## Not measured

- A current export of every kind of account. The two formats were checked against the test data of other export readers, the sessions of Claude Code and Codex against samples in public repositories.
- Whether the person or the AI was right. No rule can tell.
- Rates by model in the wild. The page counts what you objected to, and nobody objects at random: compare models in your own chats with care.
