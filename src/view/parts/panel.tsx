// A frame with a title.
import { type ReactNode, useId } from 'react';
import frame from '../styles/frame.module.css';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './panel.module.css';

interface PanelProps {
  readonly title: string;
  readonly children: ReactNode;
  /** If true, the frame keeps its height, and a person can move its contents. */
  readonly hasScroll?: boolean;
}

export function Panel({ title, children, hasScroll }: PanelProps) {
  const id = useId();
  return (
    <section className={join(frame.frame, css.panel)} aria-labelledby={id}>
      <h2 className={join(text.label, css.title)} id={id}>
        {title}
      </h2>
      {hasScroll ? <div className={css.scroll}>{children}</div> : children}
    </section>
  );
}
