# Area: scale

## Values

- **`flightsForEachAircraft`:** The approximate number of flights of one aircraft in one day. A flight between 2 hubs of the airline is in the movements 2 times. The register subtracts an estimate of these flights. Do not subtract them again.
- **`fleetSize`, `movements`, and `routes`:** The totals of the airline.
- **`countryShare`:** The share of the airline in its country.
- **`countryShareOfHubsInCountry`:** The same share, without the hubs in other countries.

## Questions

1. Can this number of aircraft do these movements? Find the real airline with an equivalent fleet that has the highest number of flights for each aircraft.
2. Does the airline have more aircraft than the movements make necessary? Aircraft without work are also a problem. Compare with the real airline that has an equivalent fleet and the lowest number of flights.

An equivalent fleet has the same airline type, approximately the same fleet size, and approximately the same share of large aircraft. If no airline agrees with all of these, the share of large aircraft is the most important. An aircraft on short routes does many flights in one day. An aircraft on long routes does 1 or 2.

Use the full years of the last 10 years, because the question is if the aircraft can do this. Do not use 2020 to 2023 for question 2, because the airlines had too many aircraft in these years.

Divide the flights of one year by the average number of aircraft in that year.

## Letter

For question 1, use the highest number of flights of that real airline:

| Flights for each aircraft | Letter |
|---|---|
| Not more than this number | A |
| More than this number | C |
| More than 1.5 times this number | D, because the aircraft cannot do these flights |

If no source gives an accurate number, make an estimate and add 10% to it before you use the table.

For question 2, divide the number of the airline by the lowest number of the real airline. Subtract the result from 1. This is the share of the aircraft without work. Then, use the table in `.claude/skills/examine-airline/letters.md`.

## Conditions to know

- The country share compares all movements of the airline with all flights of the airlines that have their registration in the country. These numbers include flights in other countries. If the airline has hubs in other countries, use the 2 shares.
- A large share of a country or of an airport is not a problem. The shares only help you to find an equivalent real airline.
- The fleet can have aircraft of many dimensions. The form does not give the movements of each type. Thus, examine only the full fleet.
- The dimensions of the airline are not a cause. A large airline can get an A, and a small airline can get a D.
- The demand at the hubs is in the area "Network".
