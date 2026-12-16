# Area: scale

## Values

- **`flightsForEachAircraft`:** The approximate number of flights of one aircraft in one day. A flight between 2 hubs of the airline is in the movements 2 times. Thus, the correct number can be lower.
- **`movements` and `dailyCapacity` of each hub:** Compare the movements of the airline with the real movements at the airport.
- **`countryShare`:** The share of the airline in its country.
- **`countryShareOfHubsInCountry`:** The same share, without the hubs in other countries.

## Questions

1. Can this number of aircraft do these movements? Compare the result with real airlines that have the same aircraft and equivalent routes. An aircraft on short routes does many flights in one day. An aircraft on long routes does 1 or 2.
2. Does the airline have more aircraft than the movements make necessary? Aircraft without work are also a problem.
3. Is the demand in the market sufficient? Look at the population, the income, the visitors, the industry, and the real movements at each hub. Use all the demand of the real world. The register does not contain the real airlines.
4. Is the share realistic for an airline with this function? A primary airline of a small country can have a large share. Compare it with the real airlines of the country.

## Conditions to know

- The country share compares all movements of the airline with all flights of the airlines that have their registration in the country. These numbers include flights in other countries. If the airline has hubs in other countries, use the 2 shares.
- The fleet can have aircraft of many dimensions. Examine the large aircraft and the small aircraft as different groups if the player gave sufficient data.
- The dimensions of the airline are not a cause. A large airline in a large market can get an A. A small airline with no market can get a D.
