# Decisions: staff register

This document gives each decision of the owner, its date, and the text from the owner. The specification gives the result. If a decision changes, add a new decision and write which decision it replaces. Do not change the previous decision.

| Number | Date | Decision | Text from the owner |
|---|---|---|---|
| D1 | 2026-12-15 | A submission is voluntary. It makes or changes the profile and gives a rating. | "players voluntarily submitting their airlines or companies to the dashboard or management system for evaluation" |
| D2 | 2026-12-15 | There are no limits on the growth of an airline. | "nor do we want to necessarily put hard limits on their growth or size, but it should absolutely affect their 'rating'" |
| D3 | 2026-12-15 | The dimensions of an airline are not good or bad. Growth without a good cause is bad. | "Growth for the sake of growth is the ideology of cancer. But this also doesn't mean that small airlines are inherently good either." |
| D4 | 2026-12-15 | Claude does the evaluation with its judgment. | "not a purely mechanical lookup or database process but an actual critical, objective, and intelligent output by our AI systems" |
| D5 | 2026-12-15 | Claude examines the airline without a comparison first. Then, Claude compares it with all other airlines and keeps the result in a standard format. | "updates/stores the airline's information an rating in a standardized way within the system" |
| D6 | 2026-12-15 | The staff do not record each route. TAS examines the range and the airports. | "TAS actually does gate things like aircraft range" |
| D7 | 2026-12-15 | Clipper status applies to players, and ratings apply to airlines. Privileges and reputation are the primary tools of the staff. | "Clipper status tier belongs to players, not to airlines. Airlines get ratings, essentially." |
| D8 | 2026-12-15 | The register contains operational data, ratings, and statuses. It does not contain stories and does not use data from other systems of the players. | "We do not necessarily want or need to implement anything from the Wiki into the dashboard" |
| D9 | 2026-12-15 | A rating is a letter and a place. | "Letter and place" |
| D10 | 2026-12-15 | Players send submissions on Discord at this time. Thus, the project uses only GitHub and has no server. | "Discord for now" |
| D11 | 2026-12-15 | Claude finds the changes from the last submission. The player does not write them. | "It would be better if Claude sessions can compare updated forms against the ones on file" |
| D12 | 2026-12-15 | Each mechanic and each theme can change without damage to other parts. The data and the code are in STE. | "Data shouldn't touch other data, data should be hygienic and single-sources and canonical and highly organized/structured." |
| D13 | 2026-12-15 | The staff can mark players and airlines as ACTIVE or INACTIVE. | "the ability to mark which companies and users were active and which were not" |
| D14 | 2026-12-15 | Only the owner and the Claude of the owner change the code. Other staff members add records. | "you and I would probably be the only ones really changing the actual underlying code" |
| D15 | 2026-12-15 | The records are JSON. The dashboard uses TypeScript, React, Vite, and MapLibre. | "I totally agree with JSON." "Yes, go with those" |
| D16 | 2026-12-15 | Clipper status gives the maximum number of airlines. Each player starts with one. | "Everyone starts with 1. The next highest tier would get you 2." |
| D17 | 2026-12-15 | All airlines of the player must have a rating of A or better. | "Should be rated A or above." |
| D18 | 2026-12-15 | An airline can become INACTIVE, and the staff can subsequently remove it. | "Airlines go inactive or are removed from roleplay over time if there are extended periods of inactivity, neglect, or if a player's rating goes down." |
| D19 | 2026-12-15 | A low rating is not a sufficient cause to make the only airline of a player INACTIVE. | "No, they keep it" |
| D20 | 2026-12-15 | The first submission of a new player is also the application. | "Yes, one form" |
| D21 | 2026-12-15 | The register uses only the hubs and primary bases that the players give. The shares and the congestion come from all their submissions. | "we can probably just include people's self-attested hubs or major operating bases" |
| D22 | 2026-12-15 | The specification is approved. The project is made from it. | "Yes, approve it" |
| D23 | 2026-12-15 | The name of the repository is `wp-tas-global-management`. The letters "wp" are for the world, WorldPort, and "tas" is for the game. | "let's make it 'wp-tas-global-management' instead" |
| D24 | 2026-12-15 | Ajv compares the files with their schemas. Biome examines the format and the code. | "Add both" |
| D25 | 2026-12-15 | GitHub can add correct records automatically. Only `records.yml` can use the event `pull_request_target`. | "Yes, allow it" |
| D26 | 2026-12-15 | The airports come from OurAirports, the departures from the World Bank, and the capacities from data on real movements. | "Yes, load them" |
| D27 | 2026-12-15 | An evaluation keeps a letter and a maximum of 2 short notes for each area. It does not keep the causes, the comparison, or the changes that can increase the rating. This replaces the contents of the standard format in D5. | "we can simply have a couple notes if applicable" "Yes, update them" |
| D28 | 2026-12-15 | Claude uses only facts that the form, the register, or a source gives. The form does not give the function of an aircraft type. | "I am unsure how we would know the function of every aircraft type in a given fleet" |
| D29 | 2026-12-15 | The Airlines page has a filter for ACTIVE and INACTIVE. There is no page for removed airlines and no page for the rules. | "we should have a filter for active vs. inactive airlines under airlines tab" |
| D30 | 2026-12-15 | The world map is a globe. A button opens its settings and filters. | "I'd like the world map to be a globe." |
| D31 | 2026-12-15 | The first theme of the dashboard is 9845C. It has 8 colors on a black background, a font with dots, and no light theme. | "The 9845C style" |
| D32 | 2026-12-15 | The owner can easily change the appearance of the dashboard. All colors, fonts, dimensions, and symbols are in one theme file. No page contains them. | "We want to be able to easily adjust or change theme and appearance in the future without things being hard coded" |
| D33 | 2026-12-15 | The owner approved the designs of the 7 pages. The dashboard is made from modules. Each module, value, and name is in one location, and the owner can change, add, or remove a unit without a change to the others. Checks find each connection that is not permitted. | "Module, canonical, single-sourced. We don't want messy code that hard-codes things into one another" |
| D34 | 2026-12-16 | The form has 10 questions. It has one question for each airline code and one for the airline type. It has no question about the alliance, the parent company, or the causes of a change. The form is in Markdown and has a completed example. | "Airline type: (ULCC, LCC, Hybrid, FSC, Luxury)" "Full route list: (voluntary)" "we should make an example filled out form along with it" |
| D35 | 2026-12-16 | The form uses the ICAO codes of the aircraft types and the GCMap format for the routes. | "route lists should be in GCMap format" |
| D36 | 2026-12-16 | The player gives the country with its 2-letter ISO code. | "we have different users from different languages and backgrounds so we don't want problems with spelling" |
| D37 | 2026-12-16 | All letters from A to D are usual results. A problem counts only if the player must correct it, and advice has no effect. | "I want to make sure that our grading scale is strong" |
| D38 | 2026-12-16 | An evaluation compares the movements of all the airlines at an airport with its capacity. A new evaluation can have an effect on other airlines. A large share of an airport is not a problem if there is no other airline in the game. | "It speaks to reason that a new entrant or updated rating could affect *other* ratings if there are conflicts" |
| D39 | 2026-12-16 | More movements than in the real world are permitted if the airport can do them. If there is no published capacity, the register uses an estimate or the daily average in the real world. | "even if the airport is capable of physically supporting it" |
| D40 | 2026-12-16 | An airline with more movements than an airport can do gets a D in the area `airports`. The letter of the airline comes from all its areas. One area decreases this letter, but does not set it. This replaces the rule that Claude selects the letter of the airline. | "don't we grade airlines on multiple categories and then issue a composite type score?" "Yes, I approve." |
| D41 | 2026-12-16 | If airlines together have too many movements at an airport, all of them get one month to correct this. Then, only the airlines with more than their fair share get the D. | "Yes, I approve." |
| D42 | 2026-12-16 | The rules for the letters are in instruction files that the owner can correct. Test airlines with correct letters show if a change is good. | "Maybe even creating a Claude skill or something which we can progressively improve upon to efficiently process and grade." |
| D43 | 2026-12-16 | The dashboard is on GitHub Pages. All persons can open it and see all its pages, also the staff list. | "Yes, turn it on" |
| D44 | 2026-12-16 | The code contains no values. This applies to all the code, not only to the dashboard. Each number, text, and page name is in a table or a theme. The checks do not accept a value that they do not know. Only facts stay in the code, in `src/constants.ts`. Section 6.4 of the rules gives the errors that only an inspection can find. | "we don't want ***anything*** hard-coded" "everything modular, extensible, replaceable, canonical" |
