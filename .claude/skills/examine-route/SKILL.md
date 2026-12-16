---
name: examine-route
description: Examines if one route of an airline is realistic and writes the audit. Use this when a staff member gives you a questionable route. Use this also to complete an audit that has no result.
---

# Examine a route

1. Do section 1 of `.claude/skills/send-records/SKILL.md`.
2. Find the airline, the 2 airports, passenger or cargo, and the question. If one of them is missing, the staff member must give it. If a city has more than one airport in `world/`, they must tell you the correct one.
3. Look in `records/audits/` for this route. If an audit has no result, complete that audit. If it has a result, show it to the staff member. They must tell you if a new audit is necessary.
4. Find data about the route:
   - Passenger demand: the population, the visitors, the industry, and the persons who live in one region and come from the other
   - Cargo demand: the industry in the 2 regions, and the items that it makes
   - Flights in the real world on this route or on an equivalent route
   - The function of the route in the network, for example connections at a hub
   - The traffic rights, and the world rules that apply on this date
5. Select the decision: realistic or not realistic. A route that has no flights in the real world can be realistic, if there is a good cause.
6. Show the staff member the route, the facts with their sources, the decision, and its cause.
7. After the staff member accepts, write the audit. Then, do sections 2 to 5 of `.claude/skills/send-records/SKILL.md`.

These rules apply:

- The identifier of an audit is the airline, the 2 airports, and the date, for example `steppe-air-ubn-pek-20261216`.
- If an answer from the player is necessary first, write the audit with an empty `result`. The staff list then shows it.
- An audit does not change a rating. If the route is important for the airline, recommend a new evaluation.
- Do not examine the range of the aircraft or the length of the runway.
