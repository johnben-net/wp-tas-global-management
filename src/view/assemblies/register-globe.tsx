// A globe with data from the register: its labels, its land areas, and the levels of the congestion.
import type { ComponentProps } from 'react';
import { firstLayers } from '../../model/globe-data.ts';
import { levelsOn } from '../../model/names.ts';
import type { LayerId } from '../../model/types.ts';
import { useDashboard } from '../dashboard.ts';
import { Globe } from '../parts/globe/globe.tsx';
import { Legend } from '../parts/legend.tsx';

type NamesOfRegister = 'label' | 'larger' | 'smaller' | 'readLand' | 'legend';

interface RegisterGlobeProps
  extends Omit<ComponentProps<typeof Globe>, NamesOfRegister | 'showsBorders' | 'showsNames'> {
  /** The items that the globe shows. If a page does not give them, the layer table selects them. */
  readonly layers?: readonly LayerId[];
}

export function RegisterGlobe({ layers, ...props }: RegisterGlobeProps) {
  const { open, label, readLand } = useDashboard();
  const shown = layers ?? firstLayers(open);
  return (
    <Globe
      {...props}
      showsBorders={shown.includes('borders')}
      showsNames={shown.includes('airportCodes')}
      label={label('globe')}
      larger={label('larger')}
      smaller={label('smaller')}
      readLand={readLand}
      legend={<Legend items={levelsOn(open.register, open.results.date)} />}
    />
  );
}
