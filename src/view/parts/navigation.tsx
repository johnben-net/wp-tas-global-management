// The keys of all pages. On a telephone, the less important pages are behind the key "More".
import { useState } from 'react';
import { useLabel } from '../labels.ts';
import frame from '../styles/frame.module.css';
import { join } from '../styles/join.ts';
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
  readonly pages: readonly PageKey[];
}

const keyOf = ({ label, address, isSelected }: PageKey) => (
  <Key address={address} isSelected={isSelected}>
    {label}
  </Key>
);

export function Navigation({ pages }: NavigationProps) {
  const label = useLabel();
  const [isOpen, setOpen] = useState(false);
  const others = pages.filter((page) => !page.isKeyOnTelephone);
  return (
    <nav className={css.bar} aria-label={label('pages')}>
      {pages.map((page) => (
        <div key={page.id} className={page.isKeyOnTelephone ? undefined : css.wide}>
          {keyOf(page)}
        </div>
      ))}
      {others.length > 0 && (
        <div className={css.more}>
          <Key isOpen={isOpen} onSelect={() => setOpen(!isOpen)}>
            {label('more')}
          </Key>
          {isOpen && (
            <div className={join(frame.frame, css.menu)}>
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
