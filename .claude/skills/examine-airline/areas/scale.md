# Area: scale

## Values

- **`flightsForEachAircraft`:** The approximate number of flights of one aircraft in one day. A flight between 2 hubs of the airline is in the movements 2 times. The register subtracts an estimate of these flights. Do not subtract them again.
- **`fleetSize`, `movements`, and `routes`:** The totals of the airline.
- **`countryShare`:** The share of the airline in its country.
- **`countryShareOfHubsInCountry`:** The same share, without the hubs in other countries.
- **`aircraftSizes`:** The number and the share of the aircraft of each size. For the types of a real airline, use `sizeId` in `world/aircraft.json`. If a type is not there, use the definitions in `tables/aircraft-sizes.json`.

## Questions

1. Can this number of aircraft do these movements? Compare the airline with the highest number of flights for each aircraft of the real airlines that have an equivalent fleet.
2. Does the airline have more aircraft than the movements make necessary? Aircraft without work are also a problem. Compare the airline with the lowest number of flights for each aircraft of the real airlines that have an equivalent fleet.

## Equivalent fleet

Do this section 2 times, one time for each question. The 2 questions can have different real airlines. A real airline has an equivalent fleet only if all these conditions apply:

| Item | Condition |
|---|---|
| Airline type | It is the same. |
| Fleet size | The real airline has between 50% and 200% of the fleet size of the airline. |
| Share of large aircraft | The difference is not more than 10 percentage points. |
| Share of regional aircraft | The difference is not more than 10 percentage points. |

**Number of airlines:** Find a minimum of 2 of these airlines, if possible. If you find only one, it is sufficient. For question 1, use the highest number of all of them. For question 2, use the lowest number of all of them.

**Regional aircraft:** These aircraft usually do more flights in one day. Thus, if all the other conditions apply, always add these real airlines:

- For question 1, the airlines with a smaller share of regional aircraft
- For question 2, the airlines with a larger share of regional aircraft

If you find only these airlines, they can show that there is no problem, but they cannot show a problem. If the result is a problem, continue as if you found no airline.

**No airline:** Do these steps in this sequence, and stop when you find an airline:

1. Do not use the condition for the fleet size.
2. Also do not use the condition for the airline type.
3. Make an estimate for a fleet with the same shares of large and regional aircraft. Tell the staff member that you found no equivalent fleet.

Do not remove the conditions for the shares in steps 1 and 2. An aircraft on short routes does many flights in one day, but an aircraft on long routes does 1 or 2.

**Numbers of a real airline:**

- Examine all the full years of the last 10 years, because the question is if the aircraft can do this. Do not use 2020 to 2023 for question 2, because the airlines had too many aircraft in these years.
- Divide the flights of one year by the average number of aircraft in that year. The conditions also apply to the fleet of that year.
- Count the same aircraft in the flights and in the fleet. For example, if the source gives only passenger flights, do not count the cargo aircraft.
- If no source gives an accurate number, make an estimate. A number from a source is also an estimate if the source uses the word "approximately".
- For question 1, add 10% to each estimate. For question 2, subtract 10% from each estimate. Do this before you select the highest or the lowest number. Do not change an accurate number.

## Letter

For question 1, compare the airline with the highest number:

| Flights for each aircraft | Letter |
|---|---|
| Not more than this number | A |
| More than this number | C |
| More than 1.5 times this number | D, because the aircraft cannot do these flights |

For question 2, divide the number of the airline by the lowest number. Subtract the result from 1. This is the share of the aircraft without work. If it is 0 or less, there is no problem. If not, use the table in `.claude/skills/examine-airline/letters.md`.

## Conditions to know

- The country share compares all movements of the airline with all flights of the airlines that have their registration in the country. These numbers include flights in other countries. If the airline has hubs in other countries, use the 2 shares.
- A large share of a country or of an airport is not a problem.
- The fleet can have aircraft of many dimensions. The form does not give the movements of each type. Thus, examine only the full fleet.
- The dimensions of the airline are not a cause. A large airline can get an A, and a small airline can get a D.
- The demand at the hubs is in the area "Network".
