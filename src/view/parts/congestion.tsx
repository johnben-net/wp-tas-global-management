// The congestion of an airport: its symbol, its value, and a line of ticks with a mark at 100%.
import type { LevelMark } from '../../model/names.ts';
import { useLabel } from '../labels.ts';
import { Level } from './level.tsx';
import { Measured } from './measured.tsx';

interface CongestionProps {
  readonly item: { readonly congestion: number | null; readonly level: LevelMark | null };
  readonly end: number;
  readonly percent: (value: number | null) => string;
}

export function Congestion({ item: { congestion, level }, end, percent }: CongestionProps) {
  const label = useLabel();
  if (congestion === null) return <Level as="notGiven">{label('notGiven')}</Level>;
  return (
    <Level as={level?.function ?? 'notGiven'} label={level?.label}>
      <Measured text={percent(congestion)} value={congestion} end={end} showsFull />
    </Level>
  );
}
