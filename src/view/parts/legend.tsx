// The symbols of the congestion levels, with their names.
import type { LevelMark } from '../../model/names.ts';
import { useLabel } from '../labels.ts';
import styles from '../styles/items.module.css';
import { Level } from './level.tsx';

interface LegendProps {
  readonly items: readonly LevelMark[];
}

export function Legend({ items }: LegendProps) {
  const label = useLabel();
  return (
    <div className={styles.items}>
      <span>{label('congestion')}</span>
      {items.map((item) => (
        <Level key={item.id} as={item.function}>
          {item.label}
        </Level>
      ))}
      <Level as="notGiven">{label('notGiven')}</Level>
    </div>
  );
}
