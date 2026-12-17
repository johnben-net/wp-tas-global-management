# Specification: staff register

This document gives the contents and the operation of the register. `docs/DECISIONS.md` gives the cause of each decision. `docs/BACKLOG.md` gives the subsequent work. At this time, the register has its tables, its world data, its record formats, its checks, its instruction files, and its calculated values. The table `tables/pages.json` gives the pages of the dashboard.

The owner approved this specification on December 15, 2026. The text **(proposal)** shows a first value. The staff use it, and the owner can change it after the first evaluations.

## 1. Function

The name of the role-play world is WorldPort. The players use The Airline Simulator (TAS) for it. TAS does not include full finances or limits on demand. TAS does not prevent a route, a network, or an airline that is not realistic. Before the register, the staff corrected this problem manually on Discord.

The register has these functions:

- Keep one profile of each airline and each player.
- Give each airline a rating for its realism.
- Show the Clipper status of each player and its privileges.
- Show the world on maps and charts.
- Give the Claude of each staff member the same data about the world.

The register does not contain the story of an airline. The register does not prevent the growth of an airline.

## 2. Glossary

The documents, the data, the code, and the dashboard use these names.

| Name | Definition |
|---|---|
| Player | A person who has one or more airlines in the role-play |
| Airline | One airline of one player |
| Submission | The answers of a player to the form, on one date |
| Evaluation | The result when Claude examines one submission and a staff member accepts it |
| Area | One part of an evaluation, for example the fleet |
| Letter | The result for an area or for an airline. `tables/letters.json` gives the letters. |
| Note | One short fact that had an effect on the letter of an area |
| Place | The position of an airline in the sequence of all airlines |
| Rating | The letter and the place |
| Clipper status | The membership of a player. It has tiers. |
| Tier | One level of Clipper status |
| Counted airline | An airline with a status that is used for the tier. `tables/statuses.json` gives these statuses. |
| Privilege | An item that a tier lets a player do |
| Status | ACTIVE, INACTIVE, or REMOVED |
| Hub | An airport that the player gives as a hub or a primary base of the airline |
| Movement | One take-off or one landing |
| Capacity | The largest number of movements that an airport can have in one day |
| Stand | A position where an aircraft of an airline can park, at the terminal or remote from it |
| Gate | A door of a terminal where the passengers go to their aircraft. Usually, each gate has one stand, but a remote stand has no gate. Thus, the gates give only the minimum number of stands. |
| Fair share | The largest number of movements for each airline at an airport that is too full |
| Audit | The record when Claude or the staff examine one questionable route |
| World rule | A rule of a country or an airport in the role-play |
| Register | All the tables and records in the repository |
| Dashboard | The pages that show the register |
| Panel | One part of a page, with a title |
| Theme | The colors, fonts, dimensions, and symbols of the dashboard |

All daily numbers are for one day in the game. One day on the calendar is one week in the game. All months are calendar months.

## 3. Structure of the repository

The name of the repository is `wp-tas-global-management`.

| Folder | Contents | Changed by |
|---|---|---|
| `records/` | Players, airlines, submissions, evaluations, audits, and alliances | Staff members |
| `tables/` | The mechanics: form, airline types, aircraft sizes, areas, letters, statuses, tiers, privileges, limits, levels, pages, panels, lists, facts, layers, labels, links, causes, and staff | Owner |
| `world/` | Countries, airports, runways, surfaces, terminals, gates, published capacities, counted stands, stands on the map, passengers, aircraft types, and world rules | Owner |
| `maps/` | The land areas and the borders that a globe shows | Owner |
| `schemas/` | One schema for each record type, for each table, for the themes, and for the maps | Owner |
| `themes/` | One folder for each theme, and the file that selects one of them | Owner |
| `.github/workflows/` | The procedures that GitHub does automatically | Owner |
| `.claude/skills/` | The instruction files for the procedures in section 7 | Owner |
| `src/` | The code, in layers | Owner |
| `tools/` | The software that reads the files, does the checks, and shows the calculated values | Owner |
| `tests/` | The tests and their sample data | Owner |
| `docs/` | The documents | Owner |

All records and tables are JSON files. Each file has a version number, `schemaVersion`. Each table and each record type has its version, and one can change without the others.

## 4. Tables

Each row in a table has an identifier, a label, a start date, and an end date. The end date is empty while the row is in use. The row does not apply on its end date. The identifier of a row contains only letters and numbers, for example `clipperSilver`. The code uses the properties of a row and does not contain its identifier.

Only the limits, the labels, the causes, the lists, the facts, and the layers are different. The code contains their identifiers, because it must know the function of each one. It does not contain their values or their texts.

Each value of a row is only in its table. This section gives the functions of the properties, not the contents of the rows.

If a row has a color on the dashboard, the row gives the name of a function from section 8.1. It does not give the color. For example, the row of a letter can give the name "caution".

### 4.1 Form

[`tables/form.json`](../tables/form.json) gives the questions. Each row is one question, and the register makes the Discord form from this table. Each row has these properties:

| Property | Function |
|---|---|
| `type` | The format of the answer. Each type has one schema in `schemas/answer-types/` that examines its answers, and one function in `src/model/answers.ts` that changes them to text. |
| `use` | The function of the answer in the code |
| `necessary` | If Yes, the player must answer the question |
| `help` | A short text that the form shows after the question. It can be empty. |
| `example` | The lines of the answer in the completed example. The airline in the example is not in the role-play. |

These rules apply:

- The answers with the uses `playerName` and `playerUserId` go into the player record. All other answers go into the submission.
- A new question usually has the use `showOnly`. Claude and the dashboard show its answer, and no code changes.
- If a question that was not necessary becomes necessary, make a new row.
- The players speak different languages. Thus, the player gives a country with its 2-letter code from the standard ISO 3166, for example `PT`. The dashboard shows the name of the country.
- The player gives the aircraft with their codes and the routes in the GCMap format. The dashboard shows the routes in the same format. For example, `LIS-OPO/FAO` is the 2 routes from LIS to OPO and to FAO.
- The command `node tools/form.ts` shows the empty form and the completed example as one Markdown text for Discord.
- The form has no question about the alliance, the parent company, or the causes of a change.

The answer to the question about the airline type is one row of [`tables/airline-types.json`](../tables/airline-types.json). The property `definition` gives the services and the prices of that type. Claude compares an airline with real airlines of the same type. The definitions are a **(proposal)**.

[`tables/aircraft-sizes.json`](../tables/aircraft-sizes.json) gives the sizes of aircraft with their definitions. Each aircraft type gives its size in `sizeId`. An aircraft on short routes does more flights in one day than an aircraft on long routes. Thus, the area "Scale" uses the share of each size to find equivalent real airlines.

### 4.2 Areas

[`tables/areas.json`](../tables/areas.json) gives the areas. Each row has these properties:

| Property | Function |
|---|---|
| `examine` | The data and the conditions that Claude examines |
| `needsPreviousSubmission` | If Yes, Claude gives no letter to this area if the airline has no previous submission |

### 4.3 Letters

[`tables/letters.json`](../tables/letters.json) gives the letters and their values. Each row has these properties:

| Property | Function |
|---|---|
| `sequence` | The position of the letter. The highest letter has the smallest number. |
| `definition` | The condition of an airline with this letter |
| `areasForAirline` | The number of areas that must have this letter before the airline gets it |
| `sufficientForClipper` | If Yes, the letter is sufficient for Clipper status |
| `sufficientForNewAirline` | If Yes, the letter is sufficient for a new airline **(proposal)** |
| `function` | The name of a function from section 8.1 |

Claude gives a letter to each area. `.claude/skills/examine-airline/letters.md` gives the steps. These rules apply:

- All letters are usual results. There is no correct number of airlines for each letter.
- Claude counts a problem only if it can write the correction and give a fact as its cause. Advice has no effect on a letter.
- A large share of an airport or a country is not a problem, because the real airlines are not in the role-play.

The register calculates the letter of the airline from the letters of its areas. It finds the lowest letter. If the number of areas with this letter is not less than its `areasForAirline`, the airline gets this letter. If not, the airline gets the next higher letter.

For example, the table can make 2 areas necessary for the lowest letter. Then, one area with this letter gives the airline only the next higher letter. Thus, one area decreases the rating, but it does not set the rating.

The sequence numbers have space between them for new letters. An A is not a reward for a large airline. A small airline with a good network can get an A.

### 4.4 Statuses

[`tables/statuses.json`](../tables/statuses.json) gives the statuses and their values. Each row has these properties:

| Property | Function |
|---|---|
| `sequence` | The position of the status. If a player and their airline have different statuses, the status with the larger number applies. |
| `getsPlace` | If Yes, an airline with this status can get a place |
| `isInShares` | If Yes, the market shares and the congestion include the airline |
| `isUsedForTier` | If Yes, the airline is a counted airline for the tier and the maximum number |
| `isOnAllPages` | If Yes, all pages show the airline |
| `isInStaffList` | If Yes, the staff list can show the airline |
| `function` | The name of a function from section 8.1 |

An airline that is not on all pages is on the Airlines page only if a person selects INACTIVE. It also has its airline page, and the page "Players" shows it with its player.

### 4.5 Tiers

[`tables/tiers.json`](../tables/tiers.json) gives the tiers and their values. The maximum numbers and the necessary ratings are decisions. The other conditions are a **(proposal)**. Each row has these properties:

| Property | Function |
|---|---|
| `sequence` | The position of the tier. The highest tier has the largest number. |
| `maximumAirlines` | The maximum number of airlines that the player can have |
| `ratingsMustBeSufficient` | If Yes, all ratings must be sufficient for Clipper status |
| `activeMonths` | The number of ACTIVE months before a player can get the tier. Section 6.3 tells how to calculate them. |
| `condition` | The condition that the staff examine. It can be empty. |

### 4.6 Privileges

[`tables/privileges.json`](../tables/privileges.json) gives the privileges. All privileges are a **(proposal)**. The property `tierId` gives the lowest tier that has the privilege. The higher tiers also have it. The maximum number of airlines is in the tier table.

### 4.7 Limits

[`tables/limits.json`](../tables/limits.json) gives the value and the unit of each limit. All limits are a **(proposal)**.

| Identifier | Function |
|---|---|
| `ratingMonths` | After this time without a new submission, a rating is OUT OF DATE |
| `correctionMonths` | The time that a player has to correct a problem |
| `removalMonths` | The time from INACTIVE until the staff can remove an airline |
| `awayMonths` | The maximum time in `timeAway` that does not count |
| `runwayMovements` | The movements that one runway can have in one day. The register uses it only if there is no published capacity. |
| `standMovements` | The movements that one stand can have in one day |
| `averageStandMovements` | The average movements of one stand in one day. They give an estimate of a missing number of stands. |
| `smallestStands` | The smallest number of stands in an estimate. An airport without traffic, map data, and gates also gets it. |
| `largeAirportStands` | The number of stands of a large airport without traffic, map data, and gates |
| `flightPassengers` | The average passengers for each movement. They give an estimate of missing real movements. |
| `hubRouteFlights` | The flights on a route between the hubs of an airline, divided by the flights on its average route. They give an estimate of the flights that the movements count again. |
| `capacityHours` | The hours in one day with the published capacity of one hour |
| `runwayLength` | A shorter runway does not increase the capacity of an airport |
| `runwayAngle` | The largest angle between parallel runways |
| `runwayDistance` | The smallest distance between parallel runways that can operate at the same time |
| `standDistance` | The smallest distance between the stands on the map. Positions that are nearer are one stand. |
| `standNumberDistance` | The largest distance between the lines of one stand on the map, if they have the same number |
| `standLineDistance` | The largest distance between lines that touch on the map |
| `listRows` | The number of rows that a list shows first |
| `decimals` | The decimals of a number that is not a full number |
| `decimalPercent` | The distance from the smallest and the largest percentage in which a percentage has decimals |
| `toolDigits` | The digits of a number that `tools/show.ts` gives |
| `sendCycles` | The number of times that GitHub tries to add the records of one pull request |
| `sharedAirlines` | The smallest number of airlines at a hub that the filter of the world map shows |

Each limit has a unit, and the schema gives the smallest and the largest value for each unit.

If you change a limit or a tier, also write the date of the change in the `startDate` of `correctionMonths`. Then, each player gets the full correction time.

### 4.8 Staff, labels, links, and causes

- **Staff:** one row for each staff member, with the GitHub account and the Discord user ID. The label is the Discord name. If a player has the same Discord user ID, the staff member is that player.
- **Labels:** all the text of the dashboard, the data report, the form, and the tools that is not in a different table. The label `language` gives the format of numbers and the names of the months. The labels `list`, `codePair`, `itemMessage`, and `betweenLinks` give the punctuation between 2 texts.
- **Format of a date:** the label `dateFormat` can contain `{day}`, `{dayWithZero}`, `{month}`, `{fullMonth}`, `{monthNumber}`, `{monthNumberWithZero}`, `{year}`, and `{shortYear}`. For example, `{day} {month} {year}` gives "10 Mar 2027".
- **Links:** one row for each address that is not in the dashboard, for example the address of the credits.
- **Causes:** one row for each cause in the staff list. The property `decisionId` selects the label of the decision. If a row gets an end date, the staff list does not show this cause after that date.

### 4.9 Levels of the congestion

[`tables/levels.json`](../tables/levels.json) gives the levels and their values. The airport gets the first level in the sequence with a maximum that is not less than its congestion. Each row has these properties:

| Property | Function |
|---|---|
| `sequence` | The position of the level. The lowest congestion has the smallest number. |
| `maximum` | The largest congestion for this level. It is a quotient, not a percentage. If it is empty, the level has no maximum. |
| `function` | The name of a color and a symbol from the group "Congestion" in section 8.1 |

Thus, the levels tell how near the movements are to the capacity. Only an airport with more movements than its capacity has the highest level. More movements than in the real world have no effect on the level. An airport without a capacity has no level.

### 4.10 Pages

Each page has one row. The identifier of the row is also the name of its module in `src/view/pages/`.

| Property | Function |
|---|---|
| `sequence` | The position of the page. The page with the smallest number opens first. |
| `parentId` | The page that opens this page. If it is empty, the page has a key at the bottom of the screen. |
| `isKeyOnTelephone` | If No, the key is behind the key "More" on a telephone |
| `opens` | The types of items that this page opens, for example airports. All links to these items go to this page. Only one page can open each type. |

If a page gets an end date, the dashboard does not show its key and its links. The other pages do not change.

A page that opens items must also export the function `nameOfItem`. The key to go back uses it. A check finds a page without this function.

### 4.11 Panels and layers

The airline page has one row for each panel in the table `panels`. The identifier of the row is also the name of its module in `src/view/pages/airline/`. The label is the title of the panel, and `sequence` gives its position. `width` gives the part of the line that the panel uses. The theme gives the number of columns for each width.

The property `uses` gives the answers that the panel shows, for example the fleet. The panel "Other answers" shows each answer that no other panel shows. Thus, if a panel gets an end date, its answers stay on the page.

The world map has one row for each item in the table `layers`. A person can show these items or remove them. These items are the borders, the airport codes, and the routes. `isShownFirst` tells if the map shows the item when a person opens the page.

If a row gets an end date, the page does not show that panel or that item.

### 4.12 Lists and facts

The table `lists` has one row for each list of the dashboard, for example the airlines or the hubs of one airline. The table `facts` has one row for each group of values that is not a list. An example is the values below the rating of an airline. The labels of these rows only help the owner. The dashboard does not show them.

Each row of `lists` has these properties:

| Property | Function |
|---|---|
| `columns` | The columns in their sequence. The owner can add, move, or remove a column. |
| `shortLines` | The screens that show each item as some short lines, not as a line with columns |
| `isCompact` | If Yes, the short lines have only a small space and no line between the items |
| `hasSteps` | If Yes, the list first shows only the number of items in the limit `listRows` |
| `function` | The name of a function from section 8.1 for all text in the list. It can be empty. |
| `emptyId` | The label of the text if the list has no items |
| `notFoundId` | The label of the text if the filters find no items |

Each column has these properties:

| Property | Function |
|---|---|
| `id` | The name of the value in the code |
| `labelId` | The label of the title |
| `width` | The name of a column width. The theme gives its dimension. |
| `position` | The position of the value in the short lines |
| `labelOn` | The screens that show the title |
| `isLessImportant` | If Yes, a laptop does not show the column |

Each row of `facts` has only `values`. Each value has an `id` and a `labelId`, as a column does.

A check finds a value that the code of the page does not know. `src/view/assemblies/values.tsx` gives the values that more than one page uses.

## 5. Records

An identifier contains only small letters, numbers, and hyphens. It does not change. Each time is in Coordinated Universal Time (UTC).

The schema of each record tells the checks which fields refer to other items and which fields can change. A field cannot change if its schema does not tell this. A new record type is one new schema.

The identifier of a submission or an evaluation is the airline and the time, for example `steppe-air-20261215t1430`. A submission uses `sentAt`, and an evaluation uses `acceptedAt`. Thus, an airline can have more than one on the same day.

### 5.1 Player

Location: `records/players/<player>.json`

| Field | Contents |
|---|---|
| `id` | The identifier of the player |
| `discordName` | The Discord name. It can change. |
| `discordUserId` | The Discord user ID: a number with 17 to 20 digits. It cannot change, and only one player can have it. |
| `startDate` | The date when the player started in the role-play |
| `statusChanges` | A sequence of changes: status, time, staff member, and cause |
| `tierChanges` | A sequence of changes: tier, time, staff member, and cause |
| `timeAway` | Start date and end date of each time when the player told the staff before they stopped. The end date is empty until the player comes back. A staff member can add the end date, but cannot change the other data. |

The last change in a sequence is the applicable one. Do not change or remove the previous changes. A new player starts with 2 changes: the first status and the first tier that apply on that date. At this time, they are ACTIVE and No Clipper status. A new airline also starts with the first status.

### 5.2 Airline

Location: `records/airlines/<airline>.json`

| Field | Contents |
|---|---|
| `id` | The identifier of the airline |
| `playerId` | The player of the airline |
| `startDate` | The date when the airline started in the role-play |
| `statusChanges` | A sequence of changes: status, time, staff member, and cause |

The name, the country, the hubs, and the fleet are not in this record. They are in the submissions.

### 5.3 Submission

Location: `records/submissions/<airline>/<time>.json`

| Field | Contents |
|---|---|
| `id` | The airline and the time |
| `airlineId` | The airline |
| `sentAt` | The time when the player sent the form |
| `staffId` | The staff member who added the submission |
| `answers` | The answer to each question, with the identifier of the question |

### 5.4 Evaluation

Location: `records/evaluations/<airline>/<time>.json`

| Field | Contents |
|---|---|
| `id` | The airline and the time |
| `submissionId` | The submission that Claude examined |
| `acceptedAt` | The time when the staff member accepted the evaluation |
| `staffId` | The staff member who accepted it |
| `areas` | For each area: the letter and the notes. The schema gives the maximum number of notes. An area with the highest letter can have no notes. All other areas have a minimum of one note. |
| `afterAirlineId` | The airline immediately before this airline in the sequence. If this airline is the first with its letter, this field is empty. |
| `sources` | The name, the address, and the date of each source |

### 5.5 Audit

Location: `records/audits/<audit>.json`

| Field | Contents |
|---|---|
| `id` | The identifier of the audit |
| `airlineId` | The airline |
| `fromAirportId`, `toAirportId`, `service` | The route, and if it is for passengers or cargo |
| `question` | The cause of the audit |
| `startedAt`, `staffId` | The time and the staff member |
| `result` | Realistic or not realistic, with the cause, the time, and the staff member. This field is empty until the audit stops. |

### 5.6 Alliance

Location: `records/alliances/<alliance>.json`

The record has the identifier, the name, the start date, and the player who started the alliance. The form has no question about the alliance. Thus, the register does not know the airlines of an alliance.

### 5.7 World data

| Table | Fields | Source |
|---|---|---|
| Sources | Name, address, contents, `credit`, and `shortCredit` | The owner |
| Countries | Code, name, departures in one year, and the year | World Bank, registered carrier departures |
| Airports | Code, name, country, position, and size. The daily average of the movements and its date. | OurAirports for the position and the size. Authorities and Wikipedia for the movements. |
| Runways | Airport, and each open runway with its names, length, width, surface, direction, and position | OurAirports |
| Surfaces | Name of the surface, and the codes for it in the source | The owner |
| Terminals | Airport, name, gates, and the date. One row for each terminal and for each part of a terminal, for example a concourse. | Wikipedia, airports, and press agencies |
| Gates from a map | Terminal or part of a terminal, its gates, and the date | OpenStreetMap |
| Capacities | Airport, the published movements, their period (one hour, one day, or one year), and the date | Authorities, coordinators, airports, and press agencies |
| Stands | Airport, the number of counted stands, and the date | Coordinators, airports, press agencies, and Wikipedia |
| Stands on the map | Airport, the number of stands that the map shows, and the date | OpenStreetMap |
| Passengers | Airport, the passengers in one year, and the date. Only for an airport without real movements. | Wikipedia |
| Aircraft types | Code, name, size, and passenger or cargo | The owner for the types, their names, and their sizes, and Wikipedia for the ICAO codes |
| World rules | Countries, airports, text, start date, and end date | The staff |

- The airport table has each `large_airport` from OurAirports. It also has each `medium_airport` that has airline flights with a schedule. It also has some other airports in China.
- The aircraft table has only the types that are in TAS. TAS has no cargo aircraft.
- The code of an aircraft type is its ICAO code. If more than one type has the same ICAO code, the standard type uses it. For example, `A21N` is the A321neo, and `B38M` is the 737 MAX 8.
- The code of the other types comes from the name, for example `A321LR` and `CRJ550`. This is also the rule if the source gives no ICAO code or more than one.
- Each value has the identifier of its source. A value without a source is not permitted.
- The departures of all countries are from the same year.
- The sources do not count the same movements. For example, some sources include private aircraft. The table of sources gives these differences.
- The register uses only sources that let other persons show their data. The file `README.md` shows the text in `credit` for each source, and the dashboard has a link to it. If a license makes a credit necessary near the data, `shortCredit` contains it, and the panel of each airport with this data shows it. After each change of a source, use `npm run readme`. A test compares the file with the table.

The file `maps/land.json` contains the land areas and the borders of the globe. It comes from Natural Earth, which is in the public domain. It is not a table of the register, because no record uses it. To make the file again, use `tools/make-land.ts`. The file also contains its source and the numbers that select the points of each coast.

The text of a world rule must be clear without more data. For example, it gives a number of months, not only "a new airline".

The register keeps the published movements and their period as the source gives them, and the model calculates the movements for one day. The label of each row gives the number in the source. `.claude/skills/examine-airport/SKILL.md` tells Claude how to find this data.

`tools/make-runways.ts` writes the runways and the size of each airport from the files of OurAirports. It changes the dimensions to meters. It does not use closed runways, helicopter areas, and lines with an error. The tool shows the open lines that it does not use.

If the source has a new code for a surface, the tool also shows it. Then, add this code to the surface table. The tool writes all rows again. Thus, do not correct a row manually.

The terminal table obeys these rules:

- Each terminal and each part has an identifier that does not change. Thus, a different record can refer to it, for example a claim of an airline.
- A part gives the identifier of its terminal. A part does not contain other parts.
- `gates` contains groups of gates with subsequent numbers. `numberOfGates` is only for a number that the source gives. If it is missing, the model counts the gates in the groups.
- If some gates have 2 numbers, the model counts them 2 times. Thus, `numberOfGates` is necessary for that terminal.
- Each gate of an airport is in the 2 tables only one time.
- If the sources do not give the gates, the terminal has no gates. If no part of a terminal has gates, the dashboard shows "Not given" only for the terminal. If some parts have gates, it shows "Not given" for each of the other parts.
- The dashboard shows the groups. If a terminal has no groups, it shows `numberOfGates`.

The table `world/map-gates.json` is only for the gates from OpenStreetMap. The license ODbL 1.0 applies to OpenStreetMap, and also to the data that comes from it. Thus, this table has the same license, and the file `world/map-gates.json.license` tells it. Data from a different source must not be in this table. If a different source gives the gates of a terminal, use that source, and keep them in the terminal table.

The table `world/map-stands.json` contains the number of stands that the map of OpenStreetMap shows. It has the same license. The tool `tools/make-map-stands.ts` writes it from a file of OpenStreetMap. The tool counts the positions where an aircraft stops:

- An aircraft stops at the end of a line that does not touch a different line. Thus, the tool does not count the lines that only connect a stand with a taxiway.
- If the 2 ends of a line touch other lines, it is a stand only if it has a number.
- If the line goes around an area, the middle of the area is the position.
- Positions with a distance that is less than `standDistance` are one stand. If they have the same number, the limit is `standNumberDistance`, and it applies to all positions of that stand.
- The letter after the number does not make a different stand. For example, 136L and 136R are for different aircraft on the same stand.

Some stands can be missing from the map, and it can also show stands for private aircraft. Thus, the model uses this number only as a minimum, and only if there is no count of the stands.

The register has the terminals of only some airports. `.claude/skills/examine-airport/SKILL.md` tells Claude how to find them.

## 6. Calculated values

The register does not keep these values. The model calculates them from the records, the tables, and the date in UTC. The dashboard gets the date when a person opens a page. Thus, a rating can become OUT OF DATE without a change to the repository.

`src/model/results.ts` gives all the values. The dashboard and the command `node tools/show.ts` use only this module. Thus, Claude and the dashboard have the same values. One more module for each page selects the values of that page and puts them in their sequence, for example `src/model/airline-list.ts`.

| Value | Procedure |
|---|---|
| Applicable submission | The submission of the last evaluation |
| New profile | The values of the last submission, if it has no evaluation. The other airlines keep their applicable submissions. |
| Applicable status | The status of the airline or the status of the player. Use the status with the larger sequence number. |
| Fleet size | The total of the numbers in the answer with the use `fleet` |
| Aircraft of each size | The total of the aircraft types with this size, and this total divided by the fleet size |
| Hub status | INACTIVE if the daily movements are 0. If not, ACTIVE. |
| Airline movements | The total of the daily movements at all hubs |
| Airport movements | The total of the daily movements of all airlines that have a hub at the airport. The model adds the applicable submissions of these airlines. |
| Airport share | The daily movements of the airline at the airport, divided by the airport movements |
| Runways at one time | The number of runways that can operate at the same time. Only runways that are not shorter than `runwayLength` count. Runways with different directions count as one runway, because the aircraft can get near each other. Parallel runways count as one runway if the distance between them is less than `runwayDistance`. An airport with only short runways has one. |
| Runway limit | The published capacity for one day. If there is none, the runways at one time multiplied by `runwayMovements`. |
| Stand limit | The number of counted stands multiplied by `standMovements`. If there is no count, and no published capacity, use the estimate of the stands. |
| Estimate of the stands | The largest of these numbers: the traffic divided by `averageStandMovements`, the stands on the map, and the number of gates. The minimum is `smallestStands`. If all of them are missing, the size of the airport gives the number of stands. |
| Number of gates | The total of all terminals. If `numberOfGates` is missing, count the different gates in the tables. If 2 doors have the same number, for example C48A and C48B, they are one gate. |
| Traffic | The daily average of the real movements. If it is missing, divide the passengers in one year by `flightPassengers` and by the days in one year. |
| Capacity | The smaller number of the runway limit and the stand limit. If the traffic is larger than the result, use the traffic. |
| Congestion | The airport movements, divided by the capacity. Section 4.9 gives its level. |
| Fair share | Only for an airport with more movements than the capacity. Divide the capacity equally between its airlines. If an airline does not use all of its part, the other airlines get the remaining movements. |
| Letter of the airline | Section 4.3 gives the procedure |
| Country share | The airline movements, divided by the daily movements of the country in the real world. To get the daily movements, multiply the departures in one year by 2 and divide by 365. Each flight has one take-off and one landing. |
| Country share of the hubs in the country | The country share without the movements at hubs in other countries |
| Flights | An estimate. The airline movements count a flight between the hubs of the airline again at its second hub. First, multiply the possible routes between the hubs by `hubRouteFlights`, and divide the result by the number of routes. This is the share that they count again. Its maximum is one. Then, add one, and divide the airline movements by the sum. |
| Flights for each aircraft | The flights, divided by the fleet size |
| Flights for each route | The flights, divided by 2, and then divided by the number of routes. The result is the flights in each direction in one day. |
| Changes | The differences between a submission and the previous submission of the airline, for each question. For the fleet size, the movements, and the routes, the value after the change is also divided by the value before it. |
| Time in the role-play | The time from `startDate` |

- If a necessary value is missing, or if a value is divided by 0, the dashboard shows "Not given".
- To add months to a date, use the same day in the subsequent month. If that month does not have the day, use its last day. The time is complete at the end of that date. For example, 3 months from 2026-07-01 are complete at the end of 2026-10-01.
- An airline that is not in market shares has no shares. Its page shows "Not given".
- The shares and the congestion use only the hubs that the players give. The register does not calculate the movements at other airports.

### 6.1 Condition of a rating

- **UNRATED:** The airline has no evaluation.
- **OUT OF DATE:** The time from the applicable submission is more than `ratingMonths`.
- **CORRECT:** All other ratings.

Only a CORRECT rating gets a place. When the model calculates a time in section 6, it does not include the days in `timeAway`. The player is back on the end date. These days do not count for a maximum of `awayMonths`. After this time, all days count again. Thus, a player who does not come back cannot keep a place and a share. **(proposal)**

### 6.2 Places

1. Read all evaluations in the sequence of `acceptedAt`. If the times are the same, use the identifier.
2. For each evaluation, remove the airline from its previous position.
3. Put the airline immediately after `afterAirlineId`, with the airlines that have the same letter. If the field is empty, put the airline first.
4. If `afterAirlineId` is not in the sequence of that letter at that time, put the airline last and add a message to the data report. A staff member cannot send a new evaluation with this problem.
5. After the last evaluation, remove each airline that does not get a place.
6. Put the letters in their sequence and count the airlines. The first airline gets place 1.

### 6.3 Clipper conditions

For each player, the model calculates these results:

- **Sufficient ratings:** The player has a minimum of one counted airline. Each counted airline has a CORRECT rating with a letter that is sufficient for Clipper status.
- **ACTIVE months:** The time from the last change to ACTIVE or from the last change to a lower tier. Use the last of these 2 dates. A player who is not ACTIVE has no ACTIVE months.
- **Possible tier:** The highest tier with satisfactory ratings and ACTIVE months. If it is higher than the tier of the player, the staff examine the `condition` of that tier and make the decision.
- **New airline:** The player can start a new airline if all these conditions apply:
  - The player is ACTIVE.
  - Each counted airline has a sufficient rating. A player without a counted airline also obeys this condition. **(proposal)**
  - The number of counted airlines is less than the maximum.

A player keeps a tier while the ratings are sufficient. The ACTIVE months apply only when a player gets a higher tier.

### 6.4 Staff list

The staff list shows the airlines and players for which a decision can be necessary. It does not include REMOVED airlines.

The player has time to correct these problems:

| Identifier | Cause | First step | Decision after `correctionMonths` |
|---|---|---|---|
| `ratingIsOutOfDate` | The rating of an ACTIVE airline is OUT OF DATE | Tell the player | Change the airline to INACTIVE |
| `ratingIsNotSufficient` | The player has Clipper status, and the rating of this counted airline is not sufficient | Tell the player | Change the player to the tier immediately before |
| `tooManyAirlines` | The player has more counted airlines than the maximum | Tell the player | The player selects the airlines that become INACTIVE |
| `airportIsFull` | 2 or more airlines at one airport together have more movements than its capacity | Tell all these players | Examine each airline that has more than its fair share. Its area `airports` gets a D. |

The staff can make these decisions immediately:

| Identifier | Cause | Decision |
|---|---|---|
| `evaluationIsMissing` | An ACTIVE airline has no evaluation, or its last submission has no evaluation | Examine the airline |
| `noActiveAirline` | An ACTIVE player has no ACTIVE airline | Change the player to INACTIVE |
| `playerIsInactive` | A player with Clipper status is not ACTIVE for more than `removalMonths` | Change the player to No Clipper status |
| `airlineIsInactive` | The airline is INACTIVE for more than `removalMonths` | Change the airline to REMOVED |
| `higherTierIsPossible` | A player can get a higher tier | Examine the tier |
| `auditHasNoResult` | An audit has no result | Complete the audit |

- The correction time starts on the date when the cause started. If the tier changed after that date, the time starts again on the date of the tier change.
- The correction time does not start before the `startDate` of `correctionMonths`.
- For a full airport, the time starts on the date when the airline became one of the airlines with the problem. A tier change does not start it again. All the airlines get the same time, and the airline that was first gets no larger share.
- One airline that has more movements than the capacity without the other airlines is not in this list. Its area `airports` gets a D immediately.
- A player who is INACTIVE keeps the tier until the end of `removalMonths`. **(proposal)**
- A cause can stop and start again. Use the date of the last start. Each airline has its cause and its correction time.
- If the last submission of the airline has no evaluation, the staff must examine it before they make a decision.
- A submission is voluntary. But an airline without new submissions becomes OUT OF DATE, and the staff can then change it to INACTIVE.
- A low rating is not a sufficient cause to make the only airline of a player INACTIVE.

## 7. Procedures for Claude

Each procedure has one instruction file. Steps 7 to 11 of section 7.1 have their file, `examine-airline`, because 2 procedures use them. The file `send-records` prepares the register and sends the records of all procedures. Each area has one file, and a check makes sure that no file is missing.

This section gives the steps, the conditions, and the results. The instruction files tell Claude how to do the steps.

Section 7 of the project rules applies to all procedures. The staff member must accept each record before Claude writes it.

### 7.1 Examine a submission

1. Get the newest version of the repository.
2. Read the form. Find the player and the airline in the register.
3. If the name of the player or the airline is not in the register, show the staff member the equivalent names. The staff member tells Claude if the item is new or has a new name.
4. If a necessary answer is missing, tell the staff member and stop.
5. If the player is new, also use section 7.2. If the airline is new and the player is not, also use section 7.3.
6. Find the changes from the last submission. Show the large changes to the staff member. If the staff member knows a cause in the role-play, use it.
7. Examine the airline without a comparison. Use the submission, the world data, and data about the real market.
8. Compare the airline with equivalent airlines in the register. Use their submissions, their values, and their evaluations.
9. Give a letter to each area, with notes if they are necessary. The register calculates the letter of the airline.
10. Compare the airline with the airlines that have the same letter, and find its position. Use the same data as in step 8.
11. Show the evaluation to the staff member in the format of section 7.5.
12. After the staff member accepts it, write the submission and the evaluation, do the checks, and send a pull request. Then, write a message for the player. It tells how they can correct each problem.

These rules apply:

- Do not use the tier of the player.
- Before the staff member accepts an evaluation, show them each other airline that gets a problem because of it.
- Do not use the dimensions of the airline as a cause. Use the market, the fleet, and the cause of the growth.
- Do not examine the range of an aircraft or the length of a runway. TAS does this.
- Do not write a fact that the form, the register, or a source does not give. For example, the form does not give the function of each aircraft type.
- If you do not find data that is important for a letter, tell the staff member.
- If Claude and the staff member do not agree on a letter, Claude does not write the evaluation. The owner makes the decision. **(proposal)**

### 7.2 New player

The first submission of a person is also their application. Claude does the procedure in section 7.1 and gives one of these recommendations **(proposal)**:

| Recommendation | Condition | Result |
|---|---|---|
| Accept | The letter is sufficient for a new airline | Claude also writes the player and the airline. |
| Change | The letter is not sufficient, but the player can correct the airline | The staff send the necessary changes to the person. |
| Do not accept | The person does not want to obey the rules of the role-play | The staff tell the person. |

The repository contains only accepted applications.

### 7.3 New airline of a player

Before the evaluation, Claude looks at the result "New airline" in section 6.3. If the player cannot start a new airline, Claude tells the staff member the cause and stops. The letter must be sufficient for a new airline. Claude also writes the airline.

### 7.4 Other procedures

| Procedure | Result |
|---|---|
| Examine an airline again | Claude does steps 7 to 12 with the last submission and writes only an evaluation. Use this when the letters, the areas, or the world rules change. |
| Change a status | Claude adds one status change to a player or an airline, with the cause from the staff member. |
| Examine a tier | Claude compares the player with the conditions and gives a recommendation. Then, Claude adds one tier change. |
| Change the data of a player | Claude changes the Discord name or adds a row to `timeAway`. |
| Examine a route | Claude examines one route, gives the cause, and writes the audit. |
| Add an alliance | Claude writes the alliance. |
| Examine an airport | Claude finds the published capacity, the stands, and the traffic of one airport. The owner adds them to `world/`. The owner also uses this procedure to make the estimates better. A tool compares each estimate with the published capacity and with the counted stands. |
| Correct the grading | Only for the owner. Claude adds a test airline with the correct letters and changes the rule. Then, 3 new sessions that do not know these letters do a test. |
| Show the staff list | Claude shows the items in section 6.4 and writes a message for each player. The staff send the messages. |

### 7.5 Format of an evaluation

Claude shows each evaluation in this sequence:

1. The airline, the country, the fleet size, and the number of hubs
2. The changes from the last submission
3. A table with the area, the letter, and the notes
4. The letter, and the areas that decreased it
5. The place, and the differences from the airline before it and the airline after it
6. The other airlines at each airport that is too full, with their fair shares
7. The missing data, if it is important for a letter
8. The sources

The register keeps only the letters of the areas, the notes, the position, and the sources. The other items help the staff member to make the decision.

## 8. Dashboard

All persons can open the dashboard. It does not contain private data. Each page reads only the results of the model.

| Page | Contents |
|---|---|
| World map | All hubs on a globe, and the list of the airlines that have these hubs. The area of a symbol shows the movements. Its shape and its color show the congestion. A person can select an airline or an airport. The key "Map settings" opens the filters and the items that the globe shows. If an airline gave a route list, the globe shows its routes. The panel of an airport shows its traffic, its airlines, its runways with a drawing, its terminals, and its gates. |
| Airlines | All airlines in the sequence of their places, with the letter, the country, the player, the tier, the fleet size, the hubs, and the date. A person can find airlines, and can select ACTIVE or INACTIVE. INACTIVE also shows the REMOVED airlines. |
| Airline | The rating, the letter and the notes of each area, and all previous evaluations. The profile and its changes, the hubs, the fleet, and the other answers. A globe with the hubs and the routes. |
| Airports | All airports with a hub, the movements, the daily average in the real world, the capacity, the congestion, and the share of each airline. |
| Countries | The airlines of each country, their movements, and their share of the real world. Also the source of the data. |
| Players | All players with the tier, the status and its start date, and the months in the role-play. Also their airlines, with the number and the maximum. The ACTIVE players are first, then the players with the highest tier. A person can find a player or an airline, and can select a tier or a status. |
| Staff list | The items in section 6.4: first the decisions to make, then the problems that a player has time to correct. Each item has its cause, its dates, and the decision. A large screen also shows the days until the last date. Also the data report, which shows each problem in the data. |

- The first page is the world map. **(proposal)**
- The map settings contain filters for the country, the congestion, the rating, and the hubs with a minimum of `sharedAirlines` airlines. They can also show or remove the borders, the airport codes, and the routes.
- A person turns the globe with a finger, a mouse, or the arrow keys. A wheel makes it larger or smaller if the page is not higher than the screen.
- The address of the map can contain an airline, an airport, or a country. Thus, the lists of airports and countries open the map at the applicable item.
- The north is at the top of the drawing of the runways. If the source does not give the position of each runway, there is no drawing. If there is no space for the name of a runway, the drawing does not show it. The list below the drawing always shows all the runways.
- The address of the page "Players" can contain a player. Thus, the name of a player on the airline page and on the map opens the page "Players" with only this player.
- The sequence of airlines does not use their dimensions. The page does not let a person put the airlines in the sequence of fleet size.
- Each color has a label or a symbol with the same function.
- A table that is too wide for a telephone shows each row as some short lines.
- Use short text. Do not add text that tells how a page or a rating operates.
- The key to go back shows the name of the last page or item, and opens it. If a person opened an address directly, the page table gives this key. The browser keeps the last pages of each address. Thus, the key stays correct if a person uses the keys of the browser or opens the page again.
- Each item has an address. Thus, a person can send a link to an airline on Discord.

### 8.1 Themes

The owner can change the appearance of the dashboard when this is necessary. The pages, the model, and the data do not change.

A theme is one folder in `themes/`. It contains `theme.json` and the font files. `themes/selected.json` selects the theme that the dashboard uses. To get a new appearance, add one theme folder and change that selection.

A theme can use the values of a different theme as its basis. The property `basis` gives the name of that theme folder. Then, the new theme gives only the values that are different, and it can use the fonts of its basis. For example, a theme with a different color for the titles contains only its label, its basis, and that color.

A theme gives a value to each of these names:

| Group | Names |
|---|---|
| Functions | Background, text, title, text that a person writes, item that a person can select, selected item, frame, line, focus, limit of a meter, correct, usual, caution, problem, and new |
| Congestion | The color and the symbol for low, moderate, high, and not given |
| Type | The font, the dimension, the weight, and the type of letters for the text, the labels, the titles, the values, and the rating |
| Space and dimensions | The space between the parts, the columns of each panel width, the lines, the corners, the keys, the meters, the fields, the panels near the globe, the drawings, and the columns of the tables |
| Lines | The type of line for a frame and for the rows of a table, and the corners of the lines on a globe |
| Dimensions of a globe | The smallest height, the largest symbol, and the dots of the land areas |
| Operation of a globe | The limits of its zoom, its movement, and the effect of a key or a wheel. Also the grid, the points of the coasts, and the smallest land area. |
| Symbols | The symbols to go back, to open an item, to select from a list, to make the globe larger or smaller, and for an option |
| Map | The land areas, the sea, the coasts, the borders, the grid, and the routes. Each one is a color, or a name of the group "Functions". |

A theme also gives the widths of the screens. It can give different values for a telephone and for a person who selects more contrast.

These rules apply:

- A name tells the function of the value, not its appearance. For example, the name is "caution", not "yellow".
- A page and a component contain no color, font, dimension, or symbol. They contain only the names.
- The globe reads the same names. A canvas cannot use a style. Thus, one module reads the names from the style file of the globe and gives them to the canvas.
- Each row of the letter and status tables selects one of the names in the group "Functions". Each row of the level table selects one of the names in the group "Congestion". Thus, a new letter does not change a theme.
- A check finds a color, a font, or a dimension that is not in a theme file.
- A check makes sure that each theme gives all values and that a person can read the text.
- The tests also compare the names with a very different theme. Only the tests use that theme.

### 8.2 The 9845C theme

This is the first theme. It is almost the same as the screen of a graphics computer from 1980. The background is black. There is no light theme.

The theme has 8 colors. Each color has the functions in this table and no other function:

| Color | Function |
|---|---|
| Black | The background |
| Green | Text, values, and a correct condition |
| White | Titles, the data that a person writes, the focus, the limit of a meter, a usual condition, and the routes on a globe |
| Cyan | Items that a person can select, and selected items |
| Yellow | A condition that can become a problem, and data that is OUT OF DATE |
| Red | A problem |
| Magenta | New items |
| Blue | Lines, land areas, and coasts. Do not use it for text. |

These values use the names:

| Value | Name | Color and symbol |
|---|---|---|
| Letter A | Correct | Green |
| Letter B | Usual | White |
| Letter C | Caution | Yellow |
| Letter D | Problem | Red |
| Low congestion | Low | Green circle |
| Moderate congestion | Moderate | Yellow diamond |
| High congestion | High | Red double diamond |
| Capacity that is not given | Not given | White square |

- The text uses a font with dots. Each letter has the same width. The titles use letters that are made from lines.
- The font contains the letters with marks that the names of airports, airlines, and players use.
- Use thin lines, not areas with color. The corners are square.
- The tiers have labels and no color.

## 9. Software

| Software | Function |
|---|---|
| TypeScript | The language of the code |
| Node.js | Operates the checks and the tests |
| Ajv | Compares each file with its schema |
| Biome | Examines the format of the files and finds errors in the code |
| React | The views |
| Vite | Makes the dashboard from the code and the data files |
| Recharts **(proposal)** | The charts |
| GitHub Actions | Does the checks and publishes the dashboard |
| GitHub Pages | Shows the dashboard |

The globe uses no map library. Its code is in `src/view/parts/globe/`, and it draws on a canvas. Decision D15 includes MapLibre. The map test shows that it is not necessary, and question 7 in `docs/BACKLOG.md` is about this.

There is no server and no database. The data files have one standard format. Thus, the project can move the data to a PostgreSQL database if this becomes necessary.

## 10. How a record goes into the register

Only the owner can change the repository directly. Each staff member has a copy of the repository in their GitHub account, and sends pull requests from that copy.

1. Claude does the checks on the computer of the staff member. The command is `node tools/check-pull-request.ts`, with the GitHub account.
2. Claude sends the new records in a pull request.
3. GitHub does the checks.
4. If the checks are satisfactory and the pull request changes only `records/`, GitHub adds the records automatically.
5. GitHub makes the dashboard again and publishes it.

If a pull request of a staff member changes a different folder, GitHub stops it. The pull request stays open, and the owner can examine it.

The file `.github/workflows/records.yml` does steps 3 and 4. It can change the repository. Thus, it uses only the code from `main`, and it reads the pull request only as data. It does not use a file from the pull request before the checks are satisfactory.

The file `.github/workflows/publish.yml` does step 5. It uses only `main`, and it does all checks before it publishes. It also starts after each change from the owner. It operates only if GitHub Pages is on in the settings of the repository, with the source "GitHub Actions". The address of the dashboard is `https://johnben-net.github.io/wp-tas-global-management/`. All persons can open it.

Usually, GitHub stops the event `pull_request_target` in a public repository. One Actions policy of the repository lets only `records.yml` use this event.

These checks apply to each record:

- The record is a file, not a link to a different file.
- The record agrees with its schema. Use only the questions that applied at `sentAt` and the areas that applied at `acceptedAt`.
- Each identifier refers to an item in the register.
- The file is in the correct location for its identifier.
- The evaluation and its submission have the same airline.
- Each area with a letter that is not the highest one has a minimum of one note.
- The status changes and the tier changes are in the sequence of their times.
- A record does not use a row after the end date of the row.
- An evaluation is not before its submission. An audit result is not before the start of the audit. An end date is not before its start date.
- The same airport or aircraft is not in a list 2 times, because the totals must count it only 1 time.
- 2 players do not have the same Discord user ID.
- No table is missing, and no limit in section 4.7 is missing.
- The type of each question agrees with its use.

These checks also apply to a pull request of a staff member:

- The GitHub account is in the staff table before the change.
- The airline in `afterAirlineId` of a new evaluation has the same letter at that time. The new evaluation does not cause this problem in a previous evaluation.
- A new evaluation examines the last submission of the airline.
- The GitHub account agrees with `staffId` in each item that the pull request adds.
- No item that the pull request adds is about the player or an airline of that staff member. This includes evaluations, status changes, tier changes, and audit results.
- If a player gets a new counted airline, the number of counted airlines is not more than the maximum.
- A new player has only the first status and the first tier. A new airline has only the first status.
- The record shows which player it is about.
- No time that the pull request adds is after the time of the check. No start date of a new record and no end date is after that date.
- The pull request does not change or remove a submission, an evaluation, or an audit result.
- The pull request does not change or remove a previous status change or tier change, a `startDate`, or a `playerId`.

GitHub does the checks again if a different pull request went into the repository first. Thus, 2 staff members cannot use the same free position for an airline.

Only the owner can do these tasks:

- Correct an error in a previous record. The message of the commit gives the cause.
- Add the first player record of a staff member, together with the row in the staff table. The check compares the Discord user IDs. Thus, a staff member can go around this rule with an incorrect user ID.
- Add the initial data of the register.

### 10.1 Initial data

The role-play started before the register. The owner adds all players and airlines in one task. The date when the player started in the role-play goes into `startDate` and the first status change.

All players start without Clipper status. Claude examines all airlines. Then, the staff give each player the tier that agrees with the conditions. The correction time starts on the date of the first release. Thus, the owner writes this date in the `startDate` of `correctionMonths`. **(proposal)**

## 11. Errors on the dashboard

The rules give the procedure for a defective record, page, and change. The dashboard shows these messages:

| Condition | Message |
|---|---|
| A previous record does not have a field | Not given |
| A value has no source | Not given |
| A record is defective | The record is not on the page. The data report shows its location and the error. |
| A page has an error | This page has an error. The other pages operate correctly. |
| There is no page at an address, or no airline with that identifier | There is no page at this address. |
| The globe cannot get the land areas or cannot start | The lists and the tables on the page continue to show the same data |
