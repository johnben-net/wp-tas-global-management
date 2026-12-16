// Each module in this folder is the contents of one panel. The panel table has a row with the same name.
import type { ComponentType } from 'react';
import type { AirlinePage } from '../../../model/airline-page.ts';

export interface ContentProps {
  readonly page: AirlinePage;
}

export interface PanelModule {
  readonly Content: ComponentType<ContentProps>;
}
