import type { MapAirline, MapHub } from '../../../model/world-map.ts';
import { useDashboard } from '../../dashboard.ts';
import { Facts } from '../../parts/facts.tsx';
import { Key } from '../../parts/key.tsx';
import { Level } from '../../parts/level.tsx';
import { Link } from '../../parts/link.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Condition, Sign } from '../../parts/sign.tsx';
import { Stack } from '../../parts/stack.tsx';
import { type Column, Table } from '../../parts/table.tsx';
import { useTexts } from '../../texts.ts';

export function AirlineDetails({ airline }: { readonly airline: MapAirline }) {
  const { label, addressOf } = useDashboard();
  const texts = useTexts();
  const { id, name, sign, country, player, tier, fleetSize, routes, airports, lines } = airline;
  const columns: readonly Column<MapHub>[] = [
    {
      id: 'level',
      label: label('congestion'),
      type: 'symbol',
      onNarrow: 'start',
      show: ({ level }) => (
        <Level as={level?.function ?? 'notGiven'} label={level?.label ?? label('notGiven')} />
      ),
    },
    {
      id: 'airport',
      label: label('airport'),
      type: 'name',
      onNarrow: 'main',
      show: (hub) => `${hub.id} ${hub.label}`,
    },
    {
      id: 'movements',
      label: label('movements'),
      type: 'number',
      onNarrow: 'line',
      needsLabel: true,
      show: ({ movements }) => texts.number(movements),
    },
  ];
  const address = addressOf('airline', id);
  return (
    <Panel title={name} hasScroll>
      <Stack isSmall>
        <div>
          <Key address={addressOf('map')} isBack>
            {label('airlines')}
          </Key>
        </div>
        <div>
          <Sign sign={sign} isLarge /> <Condition sign={sign} />
        </div>
        <Facts
          items={[
            { label: label('country'), value: country?.label ?? label('notGiven') },
            {
              label: label('player'),
              value: <Link address={addressOf('players', player.id)}>{player.label}</Link>,
            },
            { label: label('tier'), value: tier?.label ?? label('notGiven') },
            { label: label('fleetSize'), value: texts.number(fleetSize) },
            { label: label('routes'), value: texts.number(routes) },
          ]}
        />
        <Table
          columns={columns}
          items={airports}
          empty={label('notGiven')}
          narrow="always"
          addressOf={(hub) => addressOf('map', hub.id)}
        />
        {lines.length === 0 && <p>{label('noRouteList')}</p>}
        {address !== undefined && (
          <div>
            <Key address={address}>{label('openAirline')}</Key>
          </div>
        )}
      </Stack>
    </Panel>
  );
}
