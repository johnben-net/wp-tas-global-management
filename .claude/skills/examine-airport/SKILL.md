---
name: examine-airport
description: Finds the published capacity, the stands, the gates, and the traffic of an airport, which give its limit. Finds also its terminals. Use this if an airline has a hub without this data. Use this if an airline can get a D in the area airports. Use this also when the owner does not agree with the limit of an airport, or wants better estimates.
---

# Examine an airport

This procedure is the same for all airports. Thus, 2 persons who use the same sources get the same limit.

The model calculates the limit from the data. Section 6 of the specification tells you how, and `tables/limits.json` gives its values. Do not calculate the limit manually. Only find the data. Each airport has a limit, but the limit can be an estimate.

## 1. Find which data is missing

Use `node tools/show.ts airport AIRPORT`. The value `basis` gives the data from which the limit comes:

| `basis` | Where the limit comes from | Next step |
|---|---|---|
| `publishedCapacity` | From a source | Section 2 only if the airport has a new runway or a new terminal after the date of the source |
| `standCapacity` | From the counted stands | Section 3 only if the airport has a new terminal or new stands after the date of the source |
| `runwayCapacity` | An estimate from the number of runways | Sections 2 and 3 |
| `trafficCapacity` | An estimate from the traffic | Sections 2 and 3 |
| `mapCapacity` | An estimate from the stands on the map | Sections 2 and 3 |
| `gateCapacity` | An estimate from the number of gates | Sections 2 and 3 |
| `averageMovements` | From the real movements, because the estimate is smaller than these movements | Section 2 |
| `sizeCapacity` | An estimate from the size, because the register has no traffic, no map data, and no gates. This is the estimate with the largest error. | Sections 2 to 5 |

## 2. Published capacity

Look for these sources in this sequence. Examples of words that you can look for are `coordination parameters`, `capacity declaration`, and `slot`. Also use the language of the country.

1. The coordinator of the airport, the airport, or the civil aviation authority
2. A government or a press agency that gives the number of the authority

If the source has more than one number, use the first one in this list:

1. The largest number for one year that the authority lets the airport have. The `period` is `year`.
2. The total for one day. The `period` is `day`.
3. The limit for one hour. The `period` is `hour`.

In these 2 conditions, change the limit for one hour to a total for one day:

- The airport is open for less time than the limit `capacityHours`. Multiply the number by the open hours.
- The document gives a different number for each hour, and the airport has many flights at night. Add the numbers of all hours.

Do not use these numbers:

- The passengers that a terminal can have
- The movements for which an airport is made, if they are less than its real movements
- A number from before the last new runway

If there is no better number, you can use the movements for which the airport is made in a subsequent year. The label of the row must give that year.

## 3. Stands

A stand is a position where an aircraft of an airline can park. Count the stands at the terminal and the remote stands. Also count the stands for cargo aircraft.

- Do not count stands for private aircraft, military aircraft, maintenance, or the removal of ice.
- If one stand can have one large or 2 small aircraft, count it one time.
- Do not write the number of gates or of passenger bridges as the number of stands. Remote stands are missing from it. The model uses the gates as a minimum.
- If the source tells you about new stands, make sure that the number is the total. In a source from China, the word "新建" tells you that the number is only for the new stands.
- If the source gives only one part of the airport, use the number only if the airlines do not use the other parts.

Also do these steps if you find a number, because they can show that the airport has more stands at this time:

1. Send this text to `https://overpass-api.de/api/interpreter`, and keep the answer as a file. Put the IATA code in the position of `AIRPORT`. For more than one airport, use `YYZ|YUL`.

   ```text
   [out:json][timeout:170];
   area["aeroway"="aerodrome"]["iata"~"^(AIRPORT)$"]->.a;
   .a out tags;
   nwr(area.a)["aeroway"~"^(parking_position|taxiway|taxilane)$"];
   out tags geom;
   ```

2. Use `node tools/make-map-stands.ts FILE openStreetMap`. The tool counts the stands on the map, writes them into `world/map-stands.json`, and shows the number.
3. If the tool tells you that the file is not complete, do step 1 again for a smaller number of airports.
4. Compare the 2 numbers. If the map shows more than 1.5 times the counted stands, the count is possibly not correct at this time. Look for a newer number. For example, a count of `TSN` from 2017 gave 59 stands. The map showed 128, and a newer source gave 146.
5. If the number on the map is smaller than the count, some stands are missing from the map. This is usual. Keep the count.

## 4. Traffic

If the airport has no real movements in the register, find them for the newest full year. Do not use 2020 or 2021 if there is a different year. If you cannot find movements, find the passengers in one year. The model then makes an estimate.

- Some countries do not use the calendar year. The date is the last day of the year in the source, for example 2026-03-31.
- If the airport opened in that year, divide its movements by the number of days from its first flight.
- If a source gives only a part of a year, do not use it. Use the newest full year.

## 5. Terminals and gates

The map shows this data, and a claim can refer to it. If there is no count of the stands, the number of gates is also their minimum. Thus, find the gates if section 3 gave no number, or if the owner wants them for this airport.

1. First, use the map or the website of the airport. Then, use Wikipedia in English and in the language of the country. Read the license of a different source before you use it.
2. Write one row for each terminal that is open for passengers. Write one row for each concourse or pier that has a name in the source.
3. Write the gates as groups with subsequent numbers. If the numbers of 2 gates are not subsequent, write them as 2 groups.
4. Write `numberOfGates` only if the source gives this number for that terminal or that part. Do not add numbers together.
5. If the source gives stands or passenger bridges, do not write them as gates.
6. If these sources do not give the numbers of the gates, use OpenStreetMap. Its gates have the tag `aeroway=gate`, and `ref` or `name` gives the number. To get them, send the IATA code of the airport to `https://overpass-api.de/api/interpreter`.
7. Write the gates from OpenStreetMap only in `world/map-gates.json`, because a different license applies to them. The identifier is the one of the terminal.
8. The building around a gate, or the nearest building, gives its terminal. If the terminal is not clear, do not write the gate. If a gate has 2 numbers, for example "D51/F51", write each number at its concourse. Then, also find `numberOfGates` for the terminal, because the model counts this gate 2 times without it.

## 6. Examine the numbers

1. Open each page and find the number in it. The short text in a list of results is not a source.
2. If 2 sources do not agree, use the newest one from the airport or from its authority.
3. Divide the real movements by the number of stands. If the result is larger than the limit `standMovements`, some stands are missing from the count. Look for a better source.
4. If a published capacity is less than the real movements, it is usually not new. Look for a newer one.
5. If you do not find a number, write "Not found". Do not make a number.

## 7. Give the result

Show the staff member a table with each number, its period, its date, its source, and the limit that the register uses at this time.

Only the owner can change `world/`. If a different staff member uses this procedure, write this table for the owner. Then, stop.

For the owner, add the rows:

| Data | Table |
|---|---|
| Published capacity | `world/capacities.json` |
| Stands | `world/stands.json` |
| Real movements | `dailyMovements`, `movementsDate`, and `movementsSourceId` in `world/airports.json`. Divide the number for one year by 365. Section 4 gives the number of days for an airport that opened in that year. |
| Passengers, only if the real movements are missing | `world/passengers.json` |
| Terminals and gates | `world/terminals.json`. The identifier starts with the code of the airport, for example `YVRpierA`. |
| Gates from OpenStreetMap | `world/map-gates.json` |
| Stands from OpenStreetMap | `world/map-stands.json`. Only the tool writes this table. |
| A new source | `world/sources.json`. Then, use `npm run readme`. |

The label of each row gives the number and the period in the source. Then, do `npm run check` and section 1 again.

## 8. Make the estimates better

Only the owner can do this section. Each airport with a published capacity or with counted stands is a test of the estimates. Thus, more data makes the test better.

1. Use `node tools/grading-airports.ts`. It compares each estimate with the published capacity and with the counted stands, and it gives the data from which the estimate comes. It also shows the real movements for each counted stand, and the usual number of stands for each size of airport.
2. If only one airport is not correct, add its data. Do not change a value because of one airport.
3. If the estimates of many airports have the same error, find its cause:

| Result of the tool | Value in `tables/limits.json` |
|---|---|
| The estimates with the basis `runwayCapacity` are not correct | `runwayMovements` |
| The estimates with the basis `trafficCapacity` are not correct | `averageStandMovements` |
| The estimates with the basis `mapCapacity` are too large | `standDistance` or `standNumberDistance`. Then, make the table of the map again. |
| Many airports have more movements for each counted stand than this value | `standMovements` |
| The usual number of stands of large airports is not near this value | `largeAirportStands` |
| The usual number of stands of the other airports is larger than this value | `smallestStands` |

The tool cannot examine `flightPassengers`. Find the passengers and the movements of a minimum of 10 airports for the same year, and divide them.

4. Change one value, and use the tool again. For the first 3 rows in the table, examine the 2 middle errors. The change is good only if one becomes smaller and the other does not become larger.
5. Show the owner the errors before and after the change, and the hubs that get a different level of the congestion.
6. Write the decision of the owner in `docs/DECISIONS.md`. Also change the table below.

### Data for the values

This is the data from 2026-12-16 that gives each value. Read it before you change a value.

| Value in `tables/limits.json` | Data |
|---|---|
| `runwayMovements` | At 19 airports with a published capacity, the middle estimate from the runways is the same as the published number. The previous value was 1.5 times larger, and its estimates were too high. |
| `capacityHours` | Most flights operate in the day. The value is the number of hours from 06:00 to 22:00. |
| `standMovements` | One landing and one take-off are 2 movements. At the 21 airports with counted stands and real movements, the largest use is 8.5 movements for each stand. The value is a small quantity more than this. |
| `averageStandMovements` | With the value 4, the middle error is 20% for the published capacities and 22% for the counted stands. With 3, the errors are 20% and 44%. With 7, they are 25% and 15%. The first error is more important, because the capacity is the result that the register uses. |
| `standDistance` | This is less than the width of a stand for small aircraft of airlines. With 15 or 20 meters, the middle error for the counted stands is 22%. With 25 meters, it is 24%, and with 30 meters, it is 33%. |
| `standNumberDistance` | The lines for different aircraft on one stand are nearer than this. The same number is used again only in a different area. |
| `standLineDistance` | Persons draw the lines of the map from pictures. Thus, 2 lines that touch can have a small distance between them. |
| `smallestStands` | The middle estimate of the other airports with only passengers is less than this value. Thus, the value is a safe minimum. |
| `largeAirportStands` | The middle estimate of 199 large airports with only passengers is 8.7 stands. |
| `flightPassengers` | At 513 large airports with the 2 numbers for the same year, the middle is 119 passengers for each movement. |
