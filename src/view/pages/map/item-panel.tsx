// The panel at the side of the globe. It has the key to the previous page or item.
import type { ReactNode } from 'react';
import { Back, type BackTarget } from '../../parts/back.tsx';
import { Panel } from '../../parts/panel.tsx';
import { Stack } from '../../parts/stack.tsx';

interface ItemPanelProps {
  readonly title: string;
  readonly back: BackTarget | undefined;
  readonly children: ReactNode;
}

export function ItemPanel({ title, back, children }: ItemPanelProps) {
  return (
    <Panel title={title} hasScroll>
      <Stack isSmall>
        <Back to={back} />
        {children}
      </Stack>
    </Panel>
  );
}
