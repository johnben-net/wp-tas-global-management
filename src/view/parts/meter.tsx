// A quotient as a line of ticks. It is only for the eyes. Thus, also show the number as text.
import type { CSSProperties } from 'react';
import css from './meter.module.css';

interface MeterProps {
  readonly value: number;
  /** The value at the end of the meter. Use the same one for all meters in a list. */
  readonly end: number;
  /** If true, the meter has a mark at 100%. */
  readonly showsFull?: boolean | undefined;
}

/** The end of the meters in a list. A value can be more than 100%. */
export function endOf(values: readonly (number | null)[]): number {
  return Math.max(1, ...values.map((value) => value ?? 0));
}

export function Meter({ value, end, showsFull = false }: MeterProps) {
  const parts = { '--value': value / end, '--full': 1 / end } as CSSProperties;
  return (
    <span className={css.meter} style={parts} aria-hidden="true">
      <span className={css.value} />
      {showsFull && <span className={css.full} />}
    </span>
  );
}
