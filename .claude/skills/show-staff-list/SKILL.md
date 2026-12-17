---
name: show-staff-list
description: Shows the players and airlines for which the staff can make a decision, and writes a message for each player. Use this to find the subsequent tasks of the staff and the ratings that are OUT OF DATE.
---

# Show the staff list

This procedure does not write records.

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Get the items with `node tools/show.ts staffList`. Section 6.4 of the specification gives the cause and the decision for each identifier. If `canDecide` is `true`, the staff can make the decision immediately. If the decision changes a tier or a status, `tierId` or `statusId` gives the new one.
3. Show one table in the same sequence. Its columns are the item, the cause, the start date of the cause, the last date to correct it, and the decision.
4. If there are no items, tell the staff member. If an item is about the staff member, and they are not the owner, tell them that a different staff member must make the decision.
5. If a decision causes one more item, write this in the table. For example, a lower tier can make the number of airlines too high. Section 7 of `.claude/skills/send-records/SKILL.md` tells how to find the effects.
6. If the cause is `airportIsFull`, get the values with `node tools/show.ts airport AIRPORT`. Tell each player the capacity and their fair share. Tell the players with an `excess` how many movements they must remove. The players can also agree on different numbers, if the total is not more than the capacity.
7. Write one message for each player who must do something. Section 6 of `.claude/skills/send-records/SKILL.md` gives the rules.

If the staff member makes a decision, use `.claude/skills/change-status/SKILL.md`, `.claude/skills/examine-tier/SKILL.md`, or `.claude/skills/examine-airline/SKILL.md`.
