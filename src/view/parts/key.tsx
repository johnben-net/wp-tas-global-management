// An item that a person can select: a link if it has an address, or a button.
import type { ReactNode } from 'react';
import css from './key.module.css';

interface KeyProps {
  readonly children: ReactNode;
  readonly address?: string | undefined;
  readonly onSelect?: () => void;
  readonly isSelected?: boolean;
  /** True for a link to the page that contains this page. */
  readonly isBack?: boolean;
  /** For a button that opens other items. */
  readonly isOpen?: boolean;
}

export function Key({ children, address, onSelect, isSelected, isBack, isOpen }: KeyProps) {
  const names = [css.key, (isSelected || isOpen) && css.selected, isBack && css.back];
  const className = names.filter(Boolean).join(' ');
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
      aria-pressed={isSelected}
      aria-expanded={isOpen}
    >
      {children}
    </button>
  );
}
