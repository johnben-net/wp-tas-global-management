// The appearance of each value that more than one list or panel shows. Thus, a value is the same on all pages.
import type { Sign as SignData } from '../../model/airline-item.ts';
import type { Mark, Named } from '../../model/names.ts';
import type { ShareItem } from '../../model/shares.ts';
import { useDashboard } from '../dashboard.ts';
import { AirlineNames } from '../parts/airline-names.tsx';
import { Link } from '../parts/link.tsx';
import { Marked } from '../parts/marked.tsx';
import { Condition, Sign } from '../parts/sign.tsx';

/** An item with one property. Its value can be empty if the player or a source did not give it. */
type With<Name extends string, Value> = { readonly [Property in Name]: Value };

const markOf = (mark: Mark) => <Marked as={mark.function}>{mark.label}</Marked>;

export function useValues() {
  const { label, texts, addressOf } = useDashboard();
  const nameOf = (item: Named | null) => item?.label ?? label('notGiven');
  return {
    name: (item: With<'label', string>) => item.label,
    airlineName: ({ name }: With<'name', string>) => name,
    sign: ({ sign }: With<'sign', SignData>) => <Sign sign={sign} />,
    condition: ({ sign }: With<'sign', SignData>) =>
      sign.condition === 'correct' ? null : <Condition sign={sign} />,
    letter: ({ letter }: With<'letter', Mark | null>) => letter && markOf(letter),
    status: ({ status }: With<'status', Mark | null>) =>
      status ? markOf(status) : label('notGiven'),
    tier: ({ tier }: With<'tier', Named | null>) => nameOf(tier),
    player: ({ player }: With<'player', Named>) => player.label,
    playerLink: ({ player }: With<'player', Named>) => (
      <Link address={addressOf('players', player.id)}>{player.label}</Link>
    ),
    country: ({ country }: With<'country', Named | null>) => nameOf(country),
    airport: ({ id, label: name }: Named) => `${id} ${name}`,
    hubs: ({ hubs }: With<'hubs', readonly Named[]>) => hubs.map(({ id }) => id).join(' '),
    /** The airlines of an airport or a country, with their shares */
    airlines: ({ airlines }: With<'airlines', readonly ShareItem[]>) => (
      <AirlineNames items={airlines} textOf={({ share }) => texts.share(share)} />
    ),
    fleetSize: ({ fleetSize }: With<'fleetSize', number | null>) => texts.number(fleetSize),
    routes: ({ routes }: With<'routes', number | null>) => texts.number(routes),
    movements: ({ movements }: With<'movements', number | null>) => texts.number(movements),
    realMovements: ({ dailyMovements }: With<'dailyMovements', number | null>) =>
      texts.number(dailyMovements),
    capacity: ({ dailyCapacity }: With<'dailyCapacity', number | null>) =>
      texts.number(dailyCapacity),
    share: ({ share }: With<'share', number | null>) => texts.percent(share),
    formDate: ({ sentAt }: With<'sentAt', string | null>) => texts.date(sentAt),
  };
}
