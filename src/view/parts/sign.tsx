// The rating of an airline: its letter and its place, for example "B4".
import type { Sign as SignData } from '../../model/airline-item.ts';
import { useLabel } from '../labels.ts';
import frame from '../styles/frame.module.css';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import { Marked } from './marked.tsx';
import css from './sign.module.css';

interface SignProps {
  readonly sign: SignData;
}

const textOf = ({ letter, place }: SignData) => `${letter?.label ?? ''}${place ?? ''}`;

export function Sign({ sign }: SignProps) {
  return sign.letter && <Marked as={sign.letter.function}>{textOf(sign)}</Marked>;
}

/** The text for a rating that is not correct: UNRATED or OUT OF DATE. */
export function Condition({ sign: { condition } }: SignProps) {
  const label = useLabel();
  return condition === 'correct' ? null : <Marked as="caution">{label(condition)}</Marked>;
}

/** The rating in a large frame, and its condition after it. */
export function LargeSign({ sign }: SignProps) {
  return (
    <div>
      {sign.letter && (
        <Marked as={sign.letter.function}>
          <b className={join(frame.frame, text.rating, css.large)}>{textOf(sign)}</b>
        </Marked>
      )}{' '}
      <Condition sign={sign} />
    </div>
  );
}
