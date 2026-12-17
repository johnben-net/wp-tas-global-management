---
name: add-player
description: Adds a new player to the register after their first submission. Use this when a person who is not in the register sends an application. The procedure examine-submission also uses it.
---

# Add a player

Section 7.2 of the specification gives the recommendations and their conditions.

1. If you did not start with `.claude/skills/examine-submission/SKILL.md`, use that file. The form of the person is necessary.
2. Make sure that the person is new. Compare their Discord user ID with `discordUserId` in all the files in `records/players/`. A player can have a new name, but the user ID does not change.
3. Do the evaluation of their airline. Then, give the staff member one recommendation from section 7.2.
4. If the recommendation is "Change", write a message with the changes that are necessary. The staff member sends it. Do not write a record.
5. If the recommendation is "Do not accept", tell the staff member the cause. Do not write a record.
6. If the staff member accepts the player, write the player, the airline, the submission, and the evaluation.

These rules apply to the new player and airline records:

- The identifier of the player comes from the Discord name. The identifier of the airline comes from its name. Section 5 of the specification gives the permitted letters and symbols.
- `startDate` is the date of the decision.
- The first status is the row with the lowest sequence number in `tables/statuses.json`. The first tier is the row with the lowest sequence number in `tables/tiers.json`. Use only the rows that apply on this date.
- The time of the first changes is the same as `acceptedAt` of the evaluation.
- `timeAway` is empty.
