# Area: airports

This area examines only if the airports can do the movements. The demand is in the area "Network".

## Values

These values are in `hubs`. `newProfile` includes the new movements of this airline.

- **`isMoreThanCapacity`:** If `true`, this airline has more movements than the capacity, also without the other airlines.
- **`airport.movements`:** The movements of all airlines of the register at this airport.
- **`airport.dailyMovements`:** The daily average in the real world.
- **`airport.dailyCapacity`:** The largest number of movements in one day.
- **`airport.basis`:** The data that gives the capacity. `.claude/skills/examine-airport/SKILL.md` tells you what each value is.
- **`airport.fairShare`:** The largest number of movements for each airline. It is empty if the capacity is sufficient.
- **`excess`** of each airline in `airport.airlines`: The movements that it has more than its fair share.

`node tools/show.ts conflicts` gives the airports that are too full, and the last date when each airline can correct this.

## Letter

Use the first line that applies:

| Condition | Letter |
|---|---|
| `isMoreThanCapacity` is `true` for a minimum of one hub | D |
| The airline has an item in `conflicts`, and the evaluation is after its `lastDate`. In the new values, the `excess` of the airline at this airport is more than 0. | D |
| An airport is closed, or it does not let airlines use it | The share in `.claude/skills/examine-airline/letters.md` |
| The `excess` is more than 0, but there is no item in `conflicts`, or the evaluation is not after its `lastDate` | A, because the airline has time to correct it |
| All other conditions | A |

One hub with too many movements is sufficient for a D. The movements at the other hubs do not make the letter higher.

## Before you give a D

If `basis` is not `publishedCapacity` or `standCapacity`, the capacity is an estimate. Use `.claude/skills/examine-airport/SKILL.md` to find better data first.

- If you find data, tell the staff member. Only the owner can add it to the register. Wait for this before you complete the evaluation.
- If you do not find data, give the D and tell the staff member that the capacity is an estimate. They must know this before they accept the D.

## If the airlines together have too many movements

- The letter of this airline does not change immediately. All airlines at the airport get the same time to correct the problem.
- Before the staff member accepts the evaluation, show them a table of the airlines in `airport.airlines`. Give the movements, the fair share, and the `excess` of each one. Tell them which airlines get an item in the staff list because of this evaluation.
- The airline that was first at the airport does not get a larger share.

## Conditions to know

- More movements than in the real world are not a problem if the capacity is sufficient. The airline can select a smaller airport and make it a large hub. The area "Network" examines its demand.
- If `basis` is `sizeCapacity`, the register has no traffic data for the airport. Use `.claude/skills/examine-airport/SKILL.md` to find it, and tell the staff member. The missing data does not make the letter lower.
