---
name: examine-airline
description: Examines one airline and recommends its rating, with a letter and a cause for each area. Use this when a staff member wants a new evaluation or a rating of an airline in the register. If they give you a new form, use examine-submission first.
---

# Examine an airline

Section 7.1 of the specification gives the steps and the rules. This file tells you how to do steps 7 to 11.

If the airline has a new submission, use its answers. If a staff member wants a new evaluation without a new submission, first do section 1 of `.claude/skills/send-records/SKILL.md`. Then, use the last submission.

## 1. Get the data

1. Read the areas and the letters that apply on this date in `tables/areas.json` and `tables/letters.json`.
2. Get the values of the airline with section 7 of `.claude/skills/send-records/SKILL.md`. If there is a new submission, use the drafts. Its values are in `newProfile`. If not, use `profile`.
3. Read the country and the hubs in `world/`. Then, read the rules in `world/world-rules.json` that apply on this date. `world/sources.json` gives the contents and the limits of each number.
4. Find data about the real market on the internet. Find the demand in the country and at each hub, and the real airlines with an equivalent function.
5. Use the data from authorities, airports, and airlines first. Open each page and find the fact in it before you use it. The short text in a list of results is not a source. Keep the name and the address of each source that you use, and the date when you read it.
6. Do not get data from the pages of TAS, because its conditions do not let software collect data. Do not use pages that players made as a source.
7. If you make an estimate, write that it is an estimate and show how you calculated it.

Use sufficient sources for a good answer to each question in the area files. Then, do not look for more sources.

## 2. Examine each area

Do not read the evaluations of other airlines before you complete this section.

For each area that applies, read its file in `.claude/skills/examine-airline/areas/`. The name of the file is the identifier of the area. Then, do these steps:

1. Answer the questions in the file with the data.
2. Select the letter with the definition that agrees with the answers.
3. Write the cause. Give the facts that caused the letter, and not all the facts.

If data is missing, use the data that you have. Missing data that is not necessary on the form does not make a letter lower.

## 3. Compare

1. Select a maximum of 5 airlines in the register that are equivalent. They have the same country, the same hub, or the same function.
2. Read their last evaluations. Compare the causes, not only the letters.
3. If the same condition has a different letter, find the cause. If your letter is not correct, change it.
4. If the letter of the other airline is possibly not correct, tell the staff member. Do not change that airline.

If there are no equivalent airlines, `comparison` is empty.

## 4. Give the letter of the airline

The definitions in `tables/letters.json` apply to the full airline. Do not calculate the letter from the letters of the areas. One large problem can be more important than 4 good areas. One small problem is not always important for the full airline.

Write the cause. Tell the player which item was the most important.

## 5. Find the position

1. Get the sequence of the airlines with `node tools/show.ts places`.
2. Start with the first airline that has the same letter. Compare the 2 airlines. Find the airline that has better causes for its network, fleet, and growth.
3. Continue until you find an airline that is less realistic than this airline. The airline immediately before it goes into `afterAirlineId`. If there is no airline before it with the same letter, the field is empty.
4. Write the cause of the position. Give the difference from the airline before it and the airline after it.
5. Write the evaluation as a draft. Then, use `places` with the drafts to get the place of the airline.

## 6. Show the evaluation

1. Write each text with the rules in section 3 of `.claude/skills/send-records/SKILL.md`. The record must contain the same text that the staff member accepted.
2. Use the format in section 7.5 of the specification. Tell the staff member that all persons can read the evaluation.
3. The staff member must tell you if they accept it.
4. If they do not agree, they must give the cause. If the cause contains new facts, examine the applicable areas again.
5. Do not change a letter only because a person wants a different letter. If you and the staff member do not agree, do not write the evaluation. Tell them that the owner makes the decision.

Each item in `nextSteps` is one change that the player can make. Give the area that becomes better. Do not recommend that an airline becomes larger only to get a better rating.

If this is a new evaluation without a new submission, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`. Write only the evaluation.
