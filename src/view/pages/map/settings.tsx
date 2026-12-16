// The filters of the map, and the items that the globe shows.
import { changeGroup } from '../../../model/groups.ts';
import { type MapFilter, type MapSettings, NO_MAP_FILTER } from '../../../model/world-map.ts';
import { useLabel } from '../../labels.ts';
import { ListField } from '../../parts/field.tsx';
import { Groups } from '../../parts/groups.tsx';
import { Key } from '../../parts/key.tsx';
import { Options } from '../../parts/options.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Stack } from '../../parts/stack.tsx';

/** The items that the globe can show. Each name is also the identifier of its label. */
const LAYERS = ['borders', 'airportCodes', 'routes'] as const;
type Layers = readonly (typeof LAYERS)[number][];
export const FIRST_LAYERS: Layers = ['borders', 'airportCodes'];

const MORE_AIRLINES = 'moreAirlines';

interface SettingsProps {
  readonly settings: MapSettings;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
  readonly layers: Layers;
  readonly onLayers: (layers: Layers) => void;
}

export function Settings({ settings, filter, onFilter, layers, onLayers }: SettingsProps) {
  const label = useLabel();
  const { airlines, removed, needsMoreAirlines } = filter;
  return (
    <Panel title={label('mapSettings')}>
      <Stack isSmall>
        {settings.choices.map(({ id, items }) => (
          <ListField
            key={id}
            label={label(id)}
            all={label('all')}
            items={items}
            value={airlines.selected[id] ?? ''}
            onChange={(itemId) =>
              onFilter({
                ...filter,
                airlines: { ...airlines, selected: { ...airlines.selected, [id]: itemId } },
              })
            }
          />
        ))}
        {settings.properties.map((property) => (
          <Groups
            key={property.id}
            property={property}
            onChange={(...change) =>
              onFilter({ ...filter, removed: changeGroup(removed, ...change) })
            }
          />
        ))}
        <Options
          label={label('show')}
          items={[
            { id: MORE_AIRLINES, label: label('moreAirlines'), isSelected: needsMoreAirlines },
            ...LAYERS.map((id) => ({ id, label: label(id), isSelected: layers.includes(id) })),
          ]}
          onChange={(id, isSelected) => {
            if (id === MORE_AIRLINES) onFilter({ ...filter, needsMoreAirlines: isSelected });
            else
              onLayers(LAYERS.filter((item) => (item === id ? isSelected : layers.includes(item))));
          }}
        />
        <div>
          <Key onSelect={() => onFilter(NO_MAP_FILTER)}>{label('removeFilters')}</Key>
        </div>
      </Stack>
    </Panel>
  );
}
