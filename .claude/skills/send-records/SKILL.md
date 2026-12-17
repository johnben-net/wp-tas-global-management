---
name: send-records
description: Prepares the register, writes the accepted records, does the checks, and sends a pull request. All other procedures of the register use this file at their start and at their end.
---

# Send records

All procedures use this file. Do section 1 before the work. Do sections 2 to 5 after the staff member accepts the records. Section 6 applies to each message for a player. Section 7 gives all calculated values.

## 1. Before the work

If this is the first work on this computer, do these steps first:

1. Make sure that Node.js is installed, with version 26 or a newer version.
2. Make sure that the GitHub software is installed. `gh auth status` must show the account of the staff member.
3. If `origin` is the register and the staff member is not the owner, a copy is necessary. Tell the staff member that this makes a repository in their account. After they agree, use `gh repo fork --remote`.
4. Install the software for the checks with `npm ci --ignore-scripts`.
5. Use the private email address from GitHub, because all persons can read the commits. These commands do this:

```bash
git config --local user.name "$(gh api user --jq .login)"
git config --local user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
```

Do these steps each time:

1. Read `.claude/rules.md` and sections 5, 6, and 7 of `docs/SPEC.md`. All these rules apply. The other instruction files do not write them again.
2. Find the GitHub account of the staff member with `gh api user --jq .login`. Then, find the account in `tables/staff.json`. If it is not there, tell the staff member that only the owner can add it. Then, stop.
3. If the work is about the staff member or their airlines, and they are not the owner, stop. Tell them that a different staff member must do it. `isOwner` in `tables/staff.json` gives the owner.
4. Find the register with `git remote -v`. The name of its remote is `upstream` in a copy, and `origin` in the repository of the owner. This file uses the name `REMOTE` for it.
5. Do `git status --short`. If there are changes, tell the staff member and stop. Do not remove the changes.
6. Get the newest version with `git fetch REMOTE main` and `git switch --detach REMOTE/main`.

Put all your questions to the staff member in one message. Continue with the parts that do not use the answers.

## 2. Write the records

1. Make a branch with `git switch --create NAME`. Use the airline or the player and the date as its name. If there is more than one task, make one branch and one pull request for each task. Start each branch from `REMOTE/main`.
2. Write only the records that the procedure gives. Section 5 of the specification gives their locations and their fields. `schemas/records/` gives their formats. If you made drafts, copy them.
3. Use the `id` of the staff member from `tables/staff.json` as `staffId`.
4. Get the time of the decision with `date -u +%Y-%m-%dT%H:%MZ`. Do not use a time that is after it. Correct the times, the identifiers, and the file names that came from a draft.
5. Add a new change after the last change in the list. Do not touch the previous changes.
6. Correct the format with `npx biome check --write records`.

## 3. Write the text in a record

All persons can read the text in the records. Use these rules for each cause and each note:

- Use Simplified Technical English. Write short sentences with usual words. Use each word for only one function.
- Write a maximum of 25 words in a sentence and 4 sentences in a cause.
- Use the simple present, the simple past, or the simple future. Write which person or item does the task.
- Use the names in section 2 of the specification. Do not use a different name for the same item.
- Give the numbers and the facts that are the cause.
- Do not use a semicolon or a short form such as "doesn't".
- A note gives one fact that had an effect on the letter of its area. If possible, it contains a number. It does not have to be a full sentence. Examples are "21 more aircraft in 83 days" and "No cause found".
- `schemas/records/evaluations.schema.json` gives the maximum number of notes and their maximum length.
- Do not write personal data. An example is the medical condition of a player.
- Write facts about a player only if the procedure makes them necessary. Do not write if a player is good or bad.

## 4. Do the checks

1. Do `npm run check`.
2. Make one commit with `git add records` and `git commit`. The message gives the change and its cause.
3. Do `node tools/check-pull-request.ts ACCOUNT HEAD REMOTE/main`. Use the GitHub account from section 1.
4. If a check shows a problem, correct the record and use `git commit --amend`. Then, do all the checks again.
5. If you cannot correct a problem in the record, tell the staff member. Do not change a schema, a table, or a check.
6. If a check shows the same problem without your records, stop. GitHub will not accept the records. Tell the staff member to speak to the owner.

Continue only if the last command shows no problem. If there are no problems, it does not show a text.

## 5. Send the records

1. Do `git push --set-upstream origin NAME`.
2. Make the pull request:

```bash
gh pr create --repo johnben-net/wp-tas-global-management --base main --head ACCOUNT:NAME --title "CHANGE" --body "CAUSE"
```

3. GitHub adds the records automatically. Wait for approximately 2 minutes. Then, do `gh pr view NUMBER --repo johnben-net/wp-tas-global-management --json state`.
4. If the result is `MERGED`, the records are in the register. Tell the staff member, and give them the address of the pull request.
5. If the result is `OPEN`, find the cause in the messages of the procedure "Records" on GitHub. Tell the staff member.
6. If a new change in `main` is the cause, get the newest version and examine the work again. Do not send the previous results.

## 6. Messages to players

The staff member sends each message on Discord. These rules apply:

- Be polite. Give the problem and how the player can correct it. If there is a last date, give it.
- Do not write about other players.
- A submission is voluntary. Tell the player the effect if they do not send one.

## 7. Calculated values

Section 6 of the specification gives the calculated values. Do not calculate them manually. The command `node tools/show.ts` gives them for the date on which you use it:

| Parameters | Values |
|---|---|
| `airline AIRLINE` | The rating, the fleet size, the sizes of the aircraft, the movements, the hubs, the shares, the congestion, and the changes |
| `player PLAYER` | The counted airlines, the conditions of each tier, and if the player can start an airline |
| `airport AIRPORT` | The movements, the capacity, the congestion, the fair share, and the share of each airline |
| `conflicts` | The airlines at each airport that is too full, with the movements that are too many and the last date to correct them |
| `country COUNTRY` | The airlines of the country and their shares |
| `places` | The airlines with each letter in the sequence of their positions, and their places |
| `staffList` | The items in section 6.4 of the specification |

Use identifiers, for example `node tools/show.ts airline steppe-air`. The value `null` is "Not given". A country has values only if an airline in the shares uses it. An airport always has a capacity, if its data is in the register. A share of 0.25 is 25%.

A draft is a record that the staff member did not accept. Do these steps to see the values with a draft:

1. Make one new folder with `mktemp -d`. It is not in the repository. Thus, a draft cannot go into the register.
2. Write the draft with its usual location in this folder, for example `FOLDER/records/airlines/steppe-air.json`. If it changes a record, copy the record first.
3. Add `--drafts FOLDER` to the command. The command also examines the drafts. If it shows a problem in a draft, correct the draft.

An airport and a country do not include a submission that has no evaluation. `newProfile` includes its effects on each hub.

To see the effects of a decision, compare the values with the drafts and without them.
