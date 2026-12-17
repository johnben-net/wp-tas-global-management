---
name: change-player
description: Changes the Discord name of a player, or adds the dates when a player stops for some time. Use this when a player has a new Discord name. Use this also when a player tells the staff that they will stop, or when they come back.
---

# Change the data of a player

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Find the player. If 2 names are almost the same, the staff member must tell you which one is correct.
3. Make the applicable changes. All changes to the data of one player can go in one pull request:
   - **New Discord name:** Make sure that the Discord user ID is the same as in the record. If it is different, this is possibly a different person. Change `discordName`. Do not change the identifier or the name of the file.
   - **The player will stop for some time:** Add a row to `timeAway` with the start date. The end date is empty. The player must tell the staff before they stop.
   - **The player came back:** Write the end date in the last row of `timeAway`. If the status of the player is not ACTIVE, recommend `.claude/skills/change-status/SKILL.md`.
4. Show the change to the staff member. Tell them its effect: the times in section 6 of the specification do not include `timeAway`.
5. After the staff member accepts, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`.

Do not write the cause in the record. It is personal data.
