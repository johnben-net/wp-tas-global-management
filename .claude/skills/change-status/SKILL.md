---
name: change-status
description: Changes the status of a player or an airline, for example to ACTIVE, INACTIVE, or REMOVED. Use this when a player or an airline stopped or came back. Use this also when the staff want to remove an airline.
---

# Change a status

Sections 4.4 and 6.4 of the specification give the statuses and the conditions.

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Find the player or the airline, and its applicable status. If the player stopped with all their airlines, change only the player. The register calculates the effect on the airlines.
3. If the staff member did not give the cause, tell them that it is necessary.
4. If the cause is in the staff list of section 6.4, get the item with `node tools/show.ts staffList`. If `canDecide` is `false`, the player continues to have time. Tell the staff member the last date.
5. If the cause is only a low rating and this is the only airline of the player, stop. Section 6.4 does not let the staff do this.
6. Write the change as a draft. Section 7 of `.claude/skills/send-records/SKILL.md` tells how to find its effects. If the player then has more counted airlines than the maximum, stop and give the cause.
7. Show the staff member the previous status, the new status, the cause, and the effects. Effects are changes to places, shares, congestion, and the tier conditions of the player.
8. After the staff member accepts, add one item to `statusChanges`. Then, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`.
