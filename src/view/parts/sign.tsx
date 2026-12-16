// The rating of an airline: its letter and its place, for example "B4".
import type { Sign as SignData } from '../../model/airline-list.ts';
import { useLabel } from '../labels.ts';
import { Marked } from './marked.tsx';
import css from './sign.module.css';

interface SignProps {
  readonly sign: SignData;
  readonly isLarge?: boolean;
}

export function Sign({ sign: { letter, place }, isLarge }: SignProps) {
  if (letter === null) return null;
  const text = `${letter.label}${place ?? ''}`;
  return (
    <Marked as={letter.function}>{isLarge ? <b className={css.large}>{text}</b> : text}</Marked>
  );
}

/** The text for a rating that is not correct: UNRATED or OUT OF DATE. */
export function Condition({ sign: { condition } }: SignProps) {
  const label = useLabel();
  return condition === 'correct' ? null : <Marked as="caution">{label(condition)}</Marked>;
}
