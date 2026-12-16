---
name: examine-submission
description: Examines the form that a player sent on Discord and adds it to the register with an evaluation. Use this when a staff member gives you a form, an application, or new data about an airline. Use this also if they want an empty form for a player.
---

# Examine a submission

Section 7.1 of the specification gives the steps and the rules. This file tells you how to do steps 1 to 6 and step 12.

## Empty form

If the staff member wants an empty form, do these steps and then stop:

1. Get the form with `node tools/form.ts`. The text contains the empty form and a completed example.
2. Show the text in one code block. Thus, the staff member can copy it to Discord with its Markdown.

Do not change the text. It comes from the form table.

## Step 1: Prepare

Do section 1 of `.claude/skills/send-records/SKILL.md`.

## Steps 2 to 4: Read the form

1. Get the full text of the form, and the time when the player sent it. Discord shows the local time of the staff member. If you do not know their time zone, they must give it. Change the time to UTC.
2. Make one answer for each question in `tables/form.json` that applied at that time. `schemas/answer-types/` gives the format of each answer.
3. Find the identifier of each country, airport, and aircraft in `world/`. `tables/airline-types.json` gives the identifier of the airline type. If the player wrote the name of an airport, find its code. If a city has more than one airport in `world/`, the staff member must tell you the correct one. If the player wrote the code `UK`, use `GB`, because `GB` is the ISO code of the United Kingdom.
4. If an aircraft or an airport is not in `world/`, stop. Tell the staff member that only the owner can add it.
5. If the player wrote an ICAO code that more than one aircraft type has, use the type with this code in `world/aircraft.json`. For example, `A21N` is the A321neo, and the A321LR has the code `A321LR`. Tell the staff member which type you used.
6. Read the route list in the GCMap format. `LIS-OPO/FAO` is 2 routes from LIS. `LIS-OPO-FAO` is the route LIS-OPO and the route OPO-FAO. If the player used a different format, change it.
7. If the text of the player is not clear, the staff member must tell you the correct answer. Do not select one without them.
8. Make sure that the movements are correct. One flight from a hub and back to it is 2 movements at that hub. If the player possibly counted flights or routes, tell the staff member.
9. Make sure that the numbers are for one day in the game. One day on the calendar is one week in the game.
10. Show the staff member a table with each question, the text of the player, and the answer for the register.

If a necessary answer is missing, write a short message that the staff member can send to the player. The message gives the missing answers.

## Step 5: New items

- **New player:** use `.claude/skills/add-player/SKILL.md`.
- **New airline of a player in the register:** use `.claude/skills/add-airline/SKILL.md`.

## Step 6: Find the changes

1. Write the submission as a draft. If the player or the airline is new, also write these records as drafts. Section 7 of `.claude/skills/send-records/SKILL.md` gives the procedure.
2. Get the values of the airline with the drafts. The values of the new submission are in `newProfile`, and its changes are in `changes`.
3. Show the staff member each change that is large for this airline. Give the previous value, the new value, and the number of days between them.
4. If the staff member knows a cause in the role-play, use it and write it as a note of the area `growth`. If they do not know one, continue.

## Steps 7 to 11: Examine the airline

Use `.claude/skills/examine-airline/SKILL.md`.

## Step 12: Write and send

Do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`. Send all the records of this submission in one pull request.

Write a short message for the player with the letter, the place, the letter of each area, and the notes. If there is advice, write that it had no effect on the letters. For each problem in the notes, tell the player how they can correct it. Do not recommend that an airline becomes larger only to get a better rating. The register does not keep this message.
