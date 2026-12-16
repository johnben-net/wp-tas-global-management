// The airlines that use one airport or one country, with their shares.
import { describeAirline, type Sign } from './airline-item.ts';
import type { ShareResult } from './market.ts';
import { type Named, nameComparison } from './names.ts';
import type { OpenRegister } from './results.ts';

export interface ShareItem extends Named {
  readonly sign: Sign;
  readonly movements: number | null;
  readonly share: number | null;
}

/** The airline with the largest share is first. */
export function describeShares(
  open: OpenRegister,
  airlines: readonly ShareResult[],
): readonly ShareItem[] {
  const compareNames = nameComparison(open.register);
  return airlines
    .flatMap(({ airlineId, movements, share }) => {
      const airline = open.results.airlines.get(airlineId);
      if (airline === undefined) return [];
      const { name, sign } = describeAirline(open, airline);
      return [{ id: airlineId, label: name, sign, movements, share }];
    })
    .sort((a, b) => (b.movements ?? 0) - (a.movements ?? 0) || compareNames(a.label, b.label));
}
