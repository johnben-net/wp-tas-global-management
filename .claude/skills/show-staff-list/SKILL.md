---
name: show-staff-list
description: Shows the players and airlines for which the staff can make a decision, and writes a message for each player. Use this to find the subsequent tasks of the staff and the ratings that are OUT OF DATE.
---

# Show the staff list

This procedure does not write records.

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Get the date with `date -u +%Y-%m-%d`.
3. Examine each player, each airline, and each audit with the 2 tables in section 6.4 of the specification. Do not include the time in `timeAway`.
4. Show one table. Its columns are the item, the cause, the start date of the cause, the last date to correct it, and the decision. Put the items with the first last date at the top.
5. If there are no items, tell the staff member.
6. If a decision causes one more item, write this in the table. For example, a lower tier can make the number of airlines too high.
7. Write one message for each player who must do something. Section 6 of `.claude/skills/send-records/SKILL.md` gives the rules.

If the staff member makes a decision, use `.claude/skills/change-status/SKILL.md` or `.claude/skills/examine-tier/SKILL.md`.
