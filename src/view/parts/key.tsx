// An item that a person can select: a link if it has an address, or a button.
import type { ReactNode } from 'react';
import frame from '../styles/frame.module.css';
import { join } from '../styles/join.ts';
import text from '../styles/text.module.css';
import css from './key.module.css';

interface KeyProps {
  readonly children: ReactNode;
  /** The name for a screen reader, if the key shows only a symbol. */
  readonly label?: string;
  readonly address?: string | undefined;
  readonly onSelect?: () => void;
  readonly isSelected?: boolean;
  /** True for a link to the previous page or item. */
  readonly isBack?: boolean;
  /** For a button that opens other items. */
  readonly isOpen?: boolean;
}

export function Key(props: KeyProps) {
  const { children, label, address, onSelect, isSelected, isBack, isOpen } = props;
  const className = join(
    frame.frame,
    text.label,
    text.opens,
    css.key,
    (isSelected || isOpen) && css.selected,
    isBack && css.back,
  );
  if (address !== undefined)
    return (
      <a className={className} href={address} aria-current={isSelected ? 'page' : undefined}>
        {children}
      </a>
    );
  return (
    <button
      type="button"
      className={className}
      onClick={onSelect}
      aria-label={label}
      aria-pressed={isSelected}
      aria-expanded={isOpen}
    >
      {children}
    </button>
  );
}
