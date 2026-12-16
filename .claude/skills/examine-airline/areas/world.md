# Area: world

## Values

- **`congestion` of each hub:** The movements of all airlines in the register, divided by the capacity. `newProfile` includes the new movements of this airline.
- **`airportShare` of each hub:** The share of this airline in these movements.
- **The other airlines at a hub:** Use `node tools/show.ts airport AIRPORT`.

## Questions

1. Are there hubs, or routes in the route list, that make special traffic rights necessary? An example is a hub in a country that is not the country of the airline. Look for the traffic rights that the 2 countries agreed to in the real world.
2. Does the airline obey each world rule that applies to its country and its hubs?
3. Is the congestion more than 1 at a hub? Then, the airlines of the register have more movements than the airport in the real world. Find which airline caused this.
4. Do the hubs agree with the hubs of the other airlines in the country? There must be sufficient demand for 2 primary airlines at the same airport.
5. Does the airline have audits with the result "not realistic"? If the player gave a route list, did they remove the route?

## Conditions to know

- A world rule is more important than a condition in the real world.
- The airline that was first at an airport does not get a lower letter because a new airline came.
- The form has no question about a parent company or an alliance. If the staff member tells you about one, it can be the cause of a hub in a different country. The traffic rights are also necessary.
- If the capacity of an airport is empty, tell the staff member. Do not use a different number as its capacity.
