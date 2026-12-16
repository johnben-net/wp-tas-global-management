---
name: examine-tier
description: Examines if a player can get a higher Clipper tier or must get a lower tier, and changes it. Use this for all questions about Clipper status, a tier, or the maximum number of airlines of a player.
---

# Examine a tier

Section 4.5 of the specification gives the tiers. Section 6.3 gives the conditions, and section 6.4 gives the correction time.

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Get the values with `node tools/show.ts player PLAYER`.
3. Show a table with each condition of each higher tier, the value for this player, and the result.
4. For each tier with satisfactory calculated conditions, show the staff member the last condition in `tables/tiers.json`. They must tell you if the player does this. Only the staff know the answer.
5. Give one recommendation: a higher tier, the same tier, or a lower tier. Give the cause. Recommend the highest tier that has all its conditions. A player can go up more than one tier at the same time.
6. Get the staff list with `node tools/show.ts staffList`. A lower tier is possible only if an item of this player has the decision to change the tier, and `canDecide` is `true`. Use only the tier that `tierId` of the item gives. If the player then has too many airlines, tell the staff member.
7. Show the privileges that the player gets, and the privileges that stop. `tables/privileges.json` gives them.
8. After the staff member accepts, add one item to `tierChanges`. Then, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`.

The letter of an airline does not change because of the tier of its player.
