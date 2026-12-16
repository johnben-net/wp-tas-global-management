# Area: network

## Values

- **`flightsForEachRoute`:** The approximate number of flights in each direction in one day on one route.
- **`movements` of each hub, and `airport.dailyMovements`:** Compare the movements of the airline with the daily average in the real world.

## Questions

1. Is there a good cause in the real market for a hub at each airport? Examples are local demand, visitors, cargo, and a good position for connections between flights.
2. Are 2 hubs near each other? If they are, is there sufficient demand for the 2 hubs?
3. Is there sufficient passenger or cargo demand at each hub? Look at the population, the industry, the visitors, and the movements at the airport in the real world. If the airline has more than these movements, find a hub of a real airline in a city with an equivalent population and equivalent visitors.
4. Is the number of routes realistic for the movements? Many routes with almost no flights can be a problem. Many flights on a small number of routes must also have a cause.
5. If there is a route list, do fast trains decrease the demand for the short routes?

## Route list

- The route list is not necessary. If the player did not give it, examine the hubs and the number of routes. Do not make the letter lower.
- If there is a route list, examine only the routes that look questionable. Do not examine all routes.
- If one route is very questionable, recommend an audit to the staff member. `.claude/skills/examine-route/SKILL.md` gives the procedure.

## Conditions to know

- More movements than in the real world are not always a problem. A large city with many persons can be a larger hub than in the real world. A small town cannot.
- Other real airlines at the airport are not a problem, because they are not in the role-play. Thus, the airline can get their demand.
- An unusual route can be realistic. Look for its cause before you write that it is a problem.
- Traffic rights are in the area "World", and the capacity of an airport is in the area "Airports". Do not count the same problem in 2 areas.
