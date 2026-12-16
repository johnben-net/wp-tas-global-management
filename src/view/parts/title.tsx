// The title of a page, and one line of text below it.
import { Key } from './key.tsx';
import { Stack } from './stack.tsx';
import css from './title.module.css';

interface TitleProps {
  readonly children: string;
  readonly text: string;
  /** The page that contains this page. */
  readonly back?: { readonly label: string; readonly address: string | undefined } | undefined;
}

export function Title({ children, text, back }: TitleProps) {
  return (
    <Stack isSmall>
      {back?.address !== undefined && (
        <div>
          <Key address={back.address} isBack>
            {back.label}
          </Key>
        </div>
      )}
      <div>
        <title>{children}</title>
        <h1 className={css.title}>{children}</h1>
        <p className={css.text} aria-live="polite">
          {text}
        </p>
      </div>
    </Stack>
  );
}
