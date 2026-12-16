// A quotient as text, and as a line of ticks after it.
import css from './measured.module.css';
import { Meter } from './meter.tsx';

interface MeasuredProps {
  readonly text: string;
  /** If it is empty, there is only the text. */
  readonly value: number | null;
  /** The value at the end of the line of ticks */
  readonly end: number;
  readonly showsFull?: boolean;
}

export function Measured({ text, value, end, showsFull }: MeasuredProps) {
  return (
    <span className={css.measured}>
      <span className={css.text}>{text}</span>
      {value !== null && <Meter value={value} end={end} showsFull={showsFull} />}
    </span>
  );
}
