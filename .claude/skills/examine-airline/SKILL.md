---
name: examine-airline
description: Examines one airline and recommends its rating, with a letter and short notes for each area. Use this when a staff member wants a new evaluation or a rating of an airline in the register. If they give you a new form, use examine-submission first.
---

# Examine an airline

Section 7.1 of the specification gives the steps and the rules. This file tells you how to do steps 7 to 11.

If the airline has a new submission, use its answers. If a staff member wants a new evaluation without a new submission, first do section 1 of `.claude/skills/send-records/SKILL.md`. Then, use the last submission.

## 1. Get the data

1. Read the areas and the letters that apply on this date in `tables/areas.json` and `tables/letters.json`.
2. Get the values of the airline with section 7 of `.claude/skills/send-records/SKILL.md`. If there is a new submission, use the drafts. Its values are in `newProfile`. If not, use `profile`.
3. Read the country and the hubs in `world/`. Then, read the rules in `world/world-rules.json` that apply on this date. `world/sources.json` gives the contents and the limits of each number.
4. Find data about the real market on the internet. Find the demand in the country and at each hub, and the equivalent real airlines. First, use the sources in the previous evaluations of this airline and of the airlines at the same hubs. Thus, you do not have to find them again.
5. Use the data from authorities, airports, and airlines first. Open each page and find the fact in it before you use it. The short text in a list of results is not a source. Keep the name and the address of each source that you use, and the date when you read it.
6. Do not get data from the pages of TAS, because its conditions do not let software collect data. Do not use pages that players made as a source.
7. If you make an estimate, write that it is an estimate and show how you calculated it.

Use sufficient sources for a good answer to each question in the area files. Then, do not look for more sources.

The form gives only the answers to its questions. For example, it gives the aircraft types and their numbers. It does not give the function of an aircraft type, the function of a hub, or the flights on each route. Do not write these items as facts, and do not make a letter lower because of them.

The answer `airlineType` gives the type of the airline, and `tables/airline-types.json` gives its definition. Use this type in all areas:

- Compare the airline with real airlines of the same type.
- No type is better than a different type. If the fleet, the hubs, or the routes do not agree with the type, write a note in the applicable area.

## 2. Examine each area

Do not read the evaluations of other airlines before you complete this section.

For each area that applies, read its file in `.claude/skills/examine-airline/areas/`. The name of the file is the identifier of the area. Then, do these steps:

1. Answer the questions in the file with the data.
2. Find the letter with the steps in `.claude/skills/examine-airline/letters.md`. If the file of the area gives conditions for a letter, use them first.
3. Write the notes with the rules in section 3 of `.claude/skills/send-records/SKILL.md`. If the letter is not the highest letter, write a minimum of one note. If it is the highest letter, a note is usually not necessary.

If data is missing, use the data that you have. Missing data that is not necessary on the form does not make a letter lower. If missing data is important for a letter, tell the staff member.

## 3. Compare

1. Select a maximum of 5 airlines in the register that are equivalent. They have the same country, the same hub, or an equivalent fleet.
2. Read their last submissions and evaluations. Get their values with `node tools/show.ts airline AIRLINE`. Compare these facts, not only the letters and the notes.
3. If the same condition has a different letter, find the cause. If your letter is not correct, change it.
4. If the letter of the other airline is possibly not correct, tell the staff member. Do not change that airline.

The register does not keep this comparison. If there are no equivalent airlines, continue with section 4.

## 4. Give the letter of the airline

The register calculates this letter from the letters of the areas. Do not select it, and do not write it in the record. `areasForAirline` in `tables/letters.json` gives the rule:

- The register finds the lowest letter of all the areas.
- If the number of areas with this letter is sufficient, the airline gets this letter.
- If not, the airline gets the next higher letter. Thus, one very low letter decreases the rating, but it does not set the rating.

Write the evaluation as a draft with an empty `afterAirlineId`. Then, get `letterId` of the airline with the drafts. Tell the staff member which area decreased the letter.

## 5. Find the position

1. Get the sequence of the airlines with `node tools/show.ts places`.
2. Start with the first airline that has the same letter. Compare the 2 airlines with the data of section 3, because an airline with an A can have no notes. Find the airline that is more realistic.
3. Continue until you find an airline that is less realistic than this airline. The airline immediately before it goes into `afterAirlineId`. If there is no airline before it with the same letter, the field is empty.
4. Tell the staff member the difference from the airline before it and the airline after it. The register does not keep this text.
5. Write the position in the draft. Then, use `places` with the drafts to get the place of the airline.

## 6. Show the evaluation

1. Use the format in section 7.5 of the specification. Use short text. If the evaluation makes an airport too full, also show the table from the area "Airports".
2. Tell the staff member that all persons can read the letters and the notes. The record must contain the same notes that the staff member accepted.
3. The staff member must tell you if they accept it.
4. If they do not agree, they must give the cause. If the cause contains new facts, examine the applicable areas again.
5. Do not change a letter only because a person wants a different letter. If you and the staff member do not agree, do not write the evaluation. Tell them that the owner makes the decision. The owner can use `.claude/skills/correct-grading/SKILL.md` to correct the rules.

If this is a new evaluation without a new submission, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`. Write only the evaluation.
