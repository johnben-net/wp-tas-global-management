// The filters of the map, and the items that the globe shows.
import type { LayerId, LayerRow } from '../../../model/types.ts';
import { type MapFilter, type MapSettings, NO_MAP_FILTER } from '../../../model/world-map.ts';
import { Groups } from '../../assemblies/groups.tsx';
import { useDashboard } from '../../dashboard.ts';
import { Choices } from '../../parts/choices.tsx';
import { Key } from '../../parts/key.tsx';
import { Options } from '../../parts/options.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Stack } from '../../parts/stack.tsx';

const MORE_AIRLINES = 'moreAirlines';

interface SettingsProps {
  readonly settings: MapSettings;
  readonly filter: MapFilter;
  readonly onFilter: (filter: MapFilter) => void;
  /** The number of airlines that the filter for airports uses */
  readonly sharedAirlines: string;
  /** The items that the globe can show, and the ones that a person selected. */
  readonly layers: readonly LayerRow[];
  readonly shownLayers: readonly LayerId[];
  readonly onLayers: (layers: readonly LayerId[]) => void;
}

export function Settings(props: SettingsProps) {
  const { settings, filter, onFilter, sharedAirlines, layers, shownLayers, onLayers } = props;
  const { label } = useDashboard();
  const { airlines, needsMoreAirlines } = filter;
  return (
    <Panel title={label('mapSettings')}>
      <Stack isSmall>
        <Choices
          items={settings.choices}
          selected={airlines.selected}
          onChange={(selected) => onFilter({ ...filter, airlines: { ...airlines, selected } })}
        />
        <Groups
          properties={settings.properties}
          removed={filter.removed}
          onChange={(removed) => onFilter({ ...filter, removed })}
        />
        <Options
          label={label('show')}
          items={[
            {
              id: MORE_AIRLINES,
              label: label('moreAirlines', { number: sharedAirlines }),
              isSelected: needsMoreAirlines,
            },
            ...layers.map(({ id, label: name }) => ({
              id,
              label: name,
              isSelected: shownLayers.includes(id),
            })),
          ]}
          onChange={(id, isSelected) => {
            if (id === MORE_AIRLINES) onFilter({ ...filter, needsMoreAirlines: isSelected });
            else
              onLayers(
                layers
                  .map((layer) => layer.id)
                  .filter((item) => (item === id ? isSelected : shownLayers.includes(item))),
              );
          }}
        />
        <div>
          <Key onSelect={() => onFilter(NO_MAP_FILTER)}>{label('removeFilters')}</Key>
        </div>
      </Stack>
    </Panel>
  );
}
