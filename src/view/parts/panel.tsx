// A frame with a title.
import { type ReactNode, useId } from 'react';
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
    <section className={css.panel} aria-labelledby={id}>
      <h2 className={css.title} id={id}>
        {title}
      </h2>
      {hasScroll ? <div className={css.scroll}>{children}</div> : children}
    </section>
  );
}
