// The title of a page, and one line of text below it.
import { join } from '../styles/join.ts';
import type from '../styles/text.module.css';
import { Back, type BackTarget } from './back.tsx';
import { Stack } from './stack.tsx';
import css from './title.module.css';

interface TitleProps {
  readonly children: string;
  readonly text: string;
  readonly back?: BackTarget | undefined;
}

export function Title({ children, text, back }: TitleProps) {
  return (
    <Stack isSmall>
      <Back to={back} />
      <div>
        <title>{children}</title>
        <h1 className={join(type.title, css.title)}>{children}</h1>
        <p className={join(type.label, css.text)} aria-live="polite">
          {text}
        </p>
      </div>
    </Stack>
  );
}
