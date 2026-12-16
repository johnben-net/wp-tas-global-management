// Some large numbers. Each one has a name and one line of text.
import css from './figures.module.css';

interface FiguresProps {
  readonly items: readonly {
    readonly label: string;
    readonly value: string;
    readonly text: string;
  }[];
}

export function Figures({ items }: FiguresProps) {
  return (
    <dl className={css.figures}>
      {items.map(({ label, value, text }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={css.value}>{value}</dd>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
