// The key that opens the previous page or item again.
import { Key } from './key.tsx';

export interface BackTarget {
  readonly label: string;
  readonly address: string;
}

interface BackProps {
  /** Empty if there is no previous page. Then, the key does not show. */
  readonly to: BackTarget | undefined;
}

export function Back({ to }: BackProps) {
  if (to === undefined) return null;
  return (
    <div>
      <Key address={to.address} isBack>
        {to.label}
      </Key>
    </div>
  );
}
