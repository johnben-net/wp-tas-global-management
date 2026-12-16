// The keys of all pages. On a telephone, the less important pages are behind the key "More".
import { useState } from 'react';
import { Key } from './key.tsx';
import css from './navigation.module.css';

interface PageKey {
  readonly id: string;
  readonly label: string;
  readonly address: string | undefined;
  readonly isSelected: boolean;
  readonly isKeyOnTelephone: boolean;
}

interface NavigationProps {
  readonly label: string;
  readonly more: string;
  readonly pages: readonly PageKey[];
}

const keyOf = ({ label, address, isSelected }: PageKey) => (
  <Key address={address} isSelected={isSelected}>
    {label}
  </Key>
);

export function Navigation({ label, more, pages }: NavigationProps) {
  const [isOpen, setOpen] = useState(false);
  const others = pages.filter((page) => !page.isKeyOnTelephone);
  return (
    <nav className={css.bar} aria-label={label}>
      {pages.map((page) => (
        <div key={page.id} className={page.isKeyOnTelephone ? undefined : css.wide}>
          {keyOf(page)}
        </div>
      ))}
      {others.length > 0 && (
        <div className={css.more}>
          <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
            {more}
          </Key>
          {isOpen && (
            <div className={css.menu}>
              {others.map((page) => (
                <div key={page.id}>{keyOf(page)}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
