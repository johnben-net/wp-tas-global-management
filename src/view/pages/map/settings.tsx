// The map settings: the items that the globe shows.
import type { LayerId, LayerRow } from '../../../model/types.ts';
import { useDashboard } from '../../dashboard.ts';
import { Options } from '../../parts/options.tsx';
import { Panel } from '../../parts/panel.tsx';

interface SettingsProps {
  /** The items that the globe can show, and the ones that a person selected. */
  readonly layers: readonly LayerRow[];
  readonly shownLayers: readonly LayerId[];
  readonly onLayers: (layers: readonly LayerId[]) => void;
}

export function Settings({ layers, shownLayers, onLayers }: SettingsProps) {
  const { label } = useDashboard();
  return (
    <Panel title={label('mapSettings')}>
      <Options
        label={label('show')}
        items={layers.map(({ id, label: name }) => ({
          id,
          label: name,
          isSelected: shownLayers.includes(id),
        }))}
        onChange={(id, isSelected) =>
          onLayers(
            layers
              .map((layer) => layer.id)
              .filter((item) => (item === id ? isSelected : shownLayers.includes(item))),
          )
        }
      />
    </Panel>
  );
}
