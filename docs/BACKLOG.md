# Subsequent work: staff register

## 1. Decisions to make

1. Are the conditions, the privileges, and the limits in the tables correct? Sections 4.3 to 4.7 of the specification give their functions. Examine them after the first evaluations.
2. Can all staff members add world rules, or only the owner?
3. Which license does the repository have?
4. Do real airlines also operate in WorldPort? At this time, Claude compares each airline with all the demand of the real world.
5. Must the subsequent airlines of a player start with an A? At this time, a B or a C is sufficient. Then, the player has the correction time to get an A, or the staff can change the tier.
6. Is 6 months the correct value for `awayMonths`?
7. Can the project continue without MapLibre? The map test is complete. The globe of the project showed 60 pictures in one second with 5,000 routes, on the telephone of the owner and on a computer. A map library is thus not necessary.
8. Must the airport table also contain the city? The names of many airports are too long for a list. A city, for example "Lisbon", is short.
9. Must the form also have a question about the flights that do not use a hub? The movements do not include these flights. Thus, the calculated number of flights for each aircraft can be too small.

10. Are the limits of the hubs correct? `node tools/grading-airports.ts` shows the hubs with an estimate. No source gives the number of stands of `HRB`. The other hubs in this list have sufficient stands, and their limit is an estimate from the runways. For `CCS`, we found only the passengers in 2022, and no second source gives the same number. Thus, the number is not in the register.

## 2. Tests before the first record of a staff member

**New evaluation:** China Northern Airlines has letters from the previous rules. It must get a new evaluation on or after 2026-12-17, because the area `airports` starts on that date. A different staff member must accept it, because it is an airline of the owner.

**Staff access:** The Claude of one staff member sends a sample record in a pull request. The test shows if GitHub can add the record automatically, and if Claude can get data from the internet.

Each staff member must have a GitHub account and a Claude subscription that includes Claude Code.

## 3. Sequence of the work

Each step gives a result that the owner can examine. These parts of steps 1 to 4 are not complete:

- The row of each staff member in `tables/staff.json`
- The evaluation of 3 airlines from the role-play. The 3 forms are necessary first.

The sequence is:

1. Repository, rules, schemas, tables, and checks
2. World data: countries, airports, and aircraft types
3. Instruction files, and the evaluation of 3 airlines from the role-play. The instructions must tell staff members to use the private email address from GitHub in their commits.
4. Model and its tests
5. Initial data: all players and airlines
6. Dashboard: theme, airlines, and airline. The pages operate with sample data. GitHub Pages is on, and `publish.yml` operated correctly after a change from the owner. Make sure that it also operates after a pull request with records.
7. Dashboard: world map, airports, and countries. The globe is also on the airline page. The pages operate with sample data.
8. Dashboard: players and staff list. The pages operate with sample data.

## 4. Subsequent functions

These functions come from the owner, on 2026-12-16. Make a design and get the approval of the owner before you write code.

1. **More data about an airport:** If a person selects an airport on the map, the page shows its runways. Each runway has its name, its length, its width, and its surface. OurAirports gives this data for almost all airports. If a source gives the terminals and the gates, the page also shows them. All lengths are in meters.
2. **Claims:** An airline can claim a terminal, a concourse, or a group of gates at an airport where claims are important. The staff change the claims in the dashboard. This is not necessary at this time, but function 1 must make it possible. Thus, each terminal and each concourse has an identifier, and a claim can refer to it.
