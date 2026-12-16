---
name: add-airline
description: Adds one more airline to a player who is in the register. Use this when a player who has an airline wants one more. The procedure examine-submission also uses it.
---

# Add an airline

Section 7.3 of the specification gives the conditions.

1. If you did not start with `.claude/skills/examine-submission/SKILL.md`, use that file. The form of the new airline is necessary.
2. Make sure that the airline is new. An airline in the register can have a new name. If the country, the hubs, and the fleet are almost the same, the staff member must tell you if it is new.
3. Get the values with `node tools/show.ts player PLAYER`. The result "New airline" is `canStartAirline`. Show the staff member a table with these items:
   - Each counted airline of the player, its letter, and the condition of its rating
   - The tier, the maximum number of airlines, and the number of counted airlines
4. If the player cannot start a new airline, give the cause and write a message for the player. The message gives the conditions that they must correct. Then, stop.
5. Do the evaluation of the new airline. If its letter is not sufficient for a new airline, write a message with the necessary changes. Do not write a record.
6. If the player has Clipper status and the letter is not sufficient for it, tell the staff member and the player. The player has the correction time to make the letter better. Then, the staff can change the tier.
7. If the staff member accepts the airline, write the airline, the submission, and the evaluation.

The rules for the airline record are in `.claude/skills/add-player/SKILL.md`.
