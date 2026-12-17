// A part of a panel with its title.
import { type ReactNode, useId } from 'react';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './section.module.css';

interface SectionProps {
  readonly title: string;
  readonly children: ReactNode;
}

export function Section({ title, children }: SectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 className={join(text.label, css.title)} id={id}>
        {title}
      </h3>
      {children}
    </section>
  );
}
