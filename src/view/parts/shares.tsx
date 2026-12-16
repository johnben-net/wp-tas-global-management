// Some airlines in one line, each with its rating and its share.
import type { ShareItem } from '../../model/shares.ts';
import css from './shares.module.css';
import { Sign } from './sign.tsx';

interface SharesProps {
  readonly items: readonly ShareItem[];
  readonly percent: (value: number) => string;
}

export function Shares({ items, percent }: SharesProps) {
  return (
    <span className={css.shares}>
      {items.map(({ id, sign, label, share }) => (
        <span key={id}>
          <Sign sign={sign} /> {label} {share !== null && percent(share)}
        </span>
      ))}
    </span>
  );
}
