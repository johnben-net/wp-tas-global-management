// Some airlines in one line, each with its rating. A text can come after the name, for example its share.
import type { Sign as SignData } from '../../model/airline-list.ts';
import css from './airline-names.module.css';
import { Link } from './link.tsx';
import { Sign } from './sign.tsx';

interface AirlineNamesProps<Item> {
  readonly items: readonly Item[];
  readonly textOf: (item: Item) => string;
  /** Without an address, the name is usual text. */
  readonly addressOf?: (item: Item) => string | undefined;
}

export function AirlineNames<
  Item extends { readonly id: string; readonly label: string; readonly sign: SignData },
>({ items, textOf, addressOf }: AirlineNamesProps<Item>) {
  return (
    <span className={css.names}>
      {items.map((item) => (
        <span key={item.id}>
          <Sign sign={item.sign} /> <Link address={addressOf?.(item)}>{item.label}</Link>{' '}
          {textOf(item)}
        </span>
      ))}
    </span>
  );
}
