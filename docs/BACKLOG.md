# Subsequent work: staff register

## 1. Decisions to make

1. Are the conditions, the privileges, and the limits in sections 4.3 to 4.7 of the specification correct? Examine them after the first evaluations.
2. Can all staff members add world rules, or only the owner?
3. Which license does the repository have?
4. Do real airlines also operate in WorldPort? At this time, Claude compares each airline with all the demand of the real world.
5. Must the subsequent airlines of a player start with an A? At this time, a B or a C is sufficient. Then, the player has the correction time to get an A, or the staff can change the tier.
6. Is 6 months the correct value for `awayMonths`?

## 2. Tests before the dashboard

1. **Staff access:** The Claude of one staff member sends a sample record in a pull request. The test shows if GitHub can add the record automatically, and if Claude can get data from the internet.
2. **Map:** A test page shows 5,000 sample routes on a telephone.

Each staff member must have a GitHub account and a Claude subscription that includes Claude Code.

## 3. Sequence of the work

Each step gives a result that the owner can examine. These parts of steps 1 to 4 are not complete:

- The row of each staff member in `tables/staff.json`
- The aircraft types in `world/aircraft.json`. The owner must supply the names from the game.
- The evaluation of 3 airlines from the role-play. The aircraft types and the 3 forms are necessary first.

The sequence is:

1. Repository, rules, schemas, tables, and checks
2. World data: countries, airports, and aircraft types
3. Instruction files, and the evaluation of 3 airlines from the role-play. The instructions must tell staff members to use the private email address from GitHub in their commits.
4. Model and its tests
5. Initial data: all players and airlines
6. Dashboard: airlines, airline, and rules. A change from `records.yml` does not start other GitHub procedures. Thus, `records.yml` must also publish the dashboard.
7. Dashboard: world map, airports, and countries
8. Dashboard: players, staff list, and removed airlines
