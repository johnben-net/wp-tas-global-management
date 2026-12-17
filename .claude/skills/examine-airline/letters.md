# The letter of an area

`tables/letters.json` gives the definition of each letter. All letters are usual results. There is no correct number of airlines for each letter. The letter tells the player how much of the airline to correct.

Answer the questions in the file of the area. Then, do these steps for each possible problem.

## 1. Is it a problem?

It is not a problem if one of these conditions applies:

- A real airline of the same type and with approximately the same fleet size does the same. For the area "Scale", its file gives the conditions for this real airline.
- The market gives a good cause.
- It is a route, and a real airline operates it.
- It is only a large share of an airport or a country. The real airlines are not in the role-play. Thus, an airline can be the primary airline of an airport.

If it is not a problem, you can give it to the player as advice. **Advice has no effect on a letter.**

## 2. Can you write the correction?

Write one sentence with a fact: "The player must change X, because Y is not possible or no real airline does it." If you cannot write this sentence, it is advice.

## 3. Which area gets the problem?

Count each problem in only one area:

| Problem | Area |
|---|---|
| Too many flights for the aircraft, or aircraft without sufficient work | Scale |
| A hub or a route without sufficient demand | Network |
| The types, the groups, or the dimensions of the aircraft. Also a type that the airline cannot get or cannot keep in operation. | Fleet |
| More movements than the capacity of an airport | Airports |
| Traffic rights, a world rule, or an audit | World |
| A change without a good cause | Growth |

One cause can make more than one item incorrect. For example, a small country can make the hub and the large aircraft incorrect. Then, count the hub in Network and the aircraft in Fleet.

## 4. How large is the part?

Find the share of the airline that the player must correct. Add the shares of all problems in the same area.

- **Aircraft:** The share of the fleet.
- **Hubs:** All the movements at the hub, divided by the movements of the airline. Do not count only the movements that are too many.
- **Routes:** The share of the routes. Use it only if the hub of these routes has no problem.
- **Changes:** The new part without a good cause, divided by the full airline after the change. Calculate this for the fleet, the movements, and the routes, and use the largest result.

The share gives the letter of the area:

| Share | Letter |
|---|---|
| No problem | A |
| Less than 25% | B |
| 25% or more, but less than 50% | C |
| 50% or more | D |

The letter is also D if the airline cannot operate. The files of the areas "Scale" and "Airports" give these conditions.

## 5. Examine your letter

- **A:** Do not look for one more problem to prevent an A. If no problem stays after step 2, the letter is A.
- **B:** Write 2 sentences. The first one is the correction from step 2. The second one is the share that prevents a C. If you cannot write the first sentence, the letter is A. If you cannot write the second one, the letter is C.
- **C or D:** Give the same letter for the same condition each time. Do not make the letter higher because the player did good work in a different area.
