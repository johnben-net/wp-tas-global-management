---
name: correct-grading
description: Corrects the rules that Claude uses to give letters to airlines, and does a test of them with airlines that have a known correct letter. Use this when the owner does not agree with a letter. Use this also to change a rule of the grading, or to do a test of it.
---

# Correct the grading

Only the owner can do this procedure, because it changes instructions. If a different staff member wants a change, write their cause for the owner. Then, stop.

The grading has these units. Change only the applicable one:

| To change this item | Change only this unit |
|---|---|
| The steps that find a letter | `.claude/skills/examine-airline/letters.md` |
| The questions and the conditions of one area | Its file in `.claude/skills/examine-airline/areas/` |
| The number of areas that give a letter to the airline | `areasForAirline` in `tables/letters.json` |
| The limit of one airport, or the estimates of these limits | `.claude/skills/examine-airport/SKILL.md` gives the procedure |
| The flights between the hubs of an airline | `hubRouteFlights` in `tables/limits.json`. Section 6 of this file gives its data. |
| The size of an aircraft type | `sizeId` in `world/aircraft.json`. `tables/aircraft-sizes.json` gives the definitions. |
| A different limit | `tables/limits.json` |
| An airline of the test | `.claude/skills/correct-grading/test-airlines.json` |

## 1. Write the problem as a test airline

1. The owner must tell you which letter is correct, and the cause. One airline is sufficient.
2. Add this airline to `.claude/skills/correct-grading/test-airlines.json` before you change a rule. Do not use the name or the data of a player. Change the country, the fleet, or the hubs, and keep the problem.
3. `areas` gives only the letters that are not an A. Use the identifier of the letter from `tables/letters.json`, for example `letterC`. If an area is not important for this test, use `null`. `cause` gives the cause of the letters.
4. Do not change the correct letters of an airline because the graders do not find them. Only the owner can tell you that a letter was not correct.

A test of the code also examines these airlines. Use `npm run check`.

## 2. Do a test of the rules

1. Prepare the airlines in a new folder: `node tools/grading-test.ts prepare FOLDER`. The files do not contain the correct letters.
2. Start 3 new Claude sessions as graders, at the same time. They must not know the correct letters, the results of the other graders, or your work before this.
3. Give each grader only this task:

> Read `.claude/skills/examine-airline/letters.md`, `tables/letters.json`, and all files in `.claude/skills/examine-airline/areas/`. Do not read `.claude/skills/correct-grading/`, `tests/`, `tools/`, `docs/`, or `records/`.
>
> Then, examine each `airline-N.json` in FOLDER. `facts` gives the results of the research. Do not use the internet.
>
> Find the letter of each area. The area `growth` applies only if `changes` is not empty. Write FOLDER/result-GRADER.json as `[{ "airline": 1, "areas": { "scale": "A" }, "cause": "One sentence" }]`.

4. Tell each grader to give you the sentences that 2 graders could read differently.
5. Compare the results: `node tools/grading-test.ts compare FOLDER/result-1.json FOLDER/result-2.json FOLDER/result-3.json`.

The facts in the test airlines are only for the test. Do not use them as a source for the evaluation of a player.

## 3. Change the rule

1. Find the cause in the sentences of the graders. If the graders do not agree with each other, the rule is not clear. If they agree, but the letter is not correct, the rule is not correct.
2. Show the owner the change before you make it. Show which test airlines get a different letter.
3. Write a rule that applies to all airlines. Do not write a rule for only one airline.
4. If possible, remove a rule when you add one. A short file gives better results than a long one.

## 4. Do the test again

1. Do section 2 again with new graders. A grader who knows the previous rules is not sufficient.
2. All letters must be correct, and the 3 graders must agree. If not, do section 3 again.
3. The rules must not contain a quota for a letter.

## 5. Complete the change

1. Write the decision of the owner in `docs/DECISIONS.md`.
2. If the function of a letter changed, each airline gets a new evaluation from its last submission. Show the owner the list of these airlines.
3. Do `npm run check`. Then, the owner must tell you if you can send the change.

## 6. Data for `hubRouteFlights`

The value is 2.25. It comes from all the flights of 7 airlines in the US in 2025-07. The airlines have the codes `AA`, `DL`, `UA`, `WN`, `AS`, `B6`, and `HA`. The source is the government table `On_Time_Marketing_Carrier_On_Time_Performance` at `https://transtats.bts.gov`.

| Test | Result |
|---|---|
| The flights with this value, compared with the flights in the source | The average error is 4% |
| The movements without a correction, compared with the flights in the source | The average error is 18% |
| The value for one airline, for its 9 largest airports | Between 1.4 and 2.4. For `HA`, it is smaller, because most of its flights are between its hubs. |
| The value for a different airline, `AC`, at 7 airports in 2025-06 | Approximately 3.3. The value does not use this airline. |

To calculate the value again, do these steps:

1. For each airline, count the flights between each pair of airports. The 2 directions are one route.
2. Use the 2 largest airports of the airline as its hubs. Then, use the 3 largest airports, and continue until 10.
3. For each of these groups, calculate the movements and the number of flights that use a hub.
4. Find the value that gives the smallest average error between this number and the estimate.
