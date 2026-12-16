# Subsequent work: staff register

## 1. Decisions to make

1. Are the conditions, the privileges, and the limits in sections 4.3 to 4.7 of the specification correct? Examine them after the first evaluations.
2. Can all staff members add world rules, or only the owner?
3. Which license does the repository have?

## 2. Tests before the dashboard

1. **Staff access:** The Claude of one staff member sends a sample record in a pull request. The test shows if GitHub can add the record automatically, and if Claude can get data from the internet.
2. **Map:** A test page shows 5,000 sample routes on a telephone.

Each staff member must have a GitHub account and a Claude subscription that includes Claude Code.

## 3. Sequence of the work

Each step gives a result that the owner can examine. Step 1 is complete on the computer of the owner. These parts of step 1 are not complete:

- The repository on GitHub
- The row of the owner and of each staff member in `tables/staff.json`
- The approval of `.github/workflows/records.yml`. From 2026-12-02, GitHub stops the event `pull_request_target` in each public repository. The owner must give approval for this one file in the Actions settings.

The sequence is:

1. Repository, rules, schemas, tables, and checks
2. World data: countries, airports, and aircraft types
3. Instruction files, and the evaluation of 3 airlines from the role-play. The instructions must tell staff members to use the private email address from GitHub in their commits.
4. Model and its tests
5. Initial data: all players and airlines
6. Dashboard: airlines, airline, and rules. A change from `records.yml` does not start other GitHub procedures. Thus, `records.yml` must also publish the dashboard.
7. Dashboard: world map, airports, and countries
8. Dashboard: players, staff list, and removed airlines
