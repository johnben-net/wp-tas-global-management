// The frame of the dashboard. It finds the page for an address, and an error in a page stays in that page.
import './base.css';
import { Component, type ComponentType, type ReactNode, useEffect, useRef } from 'react';
import { openAddress, readAddress, writeAddress } from './address.ts';
import css from './app.module.css';
import { type Dashboard, DashboardProvider, type NameOfItem, type PageProps } from './dashboard.ts';
import { LabelContext } from './labels.ts';
import type { BackTarget } from './parts/back.tsx';
import { Navigation } from './parts/navigation.tsx';
import { Title } from './parts/title.tsx';
import { join } from './styles/join.ts';
import text from './styles/text.module.css';
import type { Trail } from './trail.ts';

interface PageModule {
  readonly Page: ComponentType<PageProps>;
  readonly nameOfItem?: NameOfItem;
}

/** Each file in this folder is one page. The row in the page table has the same name. */
const MODULES = import.meta.glob<PageModule>('./pages/*.tsx', { eager: true });
const moduleOf = (pageId: string) => MODULES[`./pages/${pageId}.tsx`];

interface GuardProps {
  readonly address: string;
  readonly message: ReactNode;
  readonly children: ReactNode;
}

/** React can find an error in a page only with a class. The error applies only to one address. */
class Guard extends Component<GuardProps, { readonly hasError: boolean }> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidUpdate({ address }: GuardProps) {
    if (this.state.hasError && address !== this.props.address) this.setState({ hasError: false });
  }

  override render() {
    return this.state.hasError ? this.props.message : this.props.children;
  }
}

/** The pages that have a key at the bottom of the screen. */
const pagesWithKey = ({ pages }: Dashboard) => pages.filter(({ parentId }) => parentId === null);

function readPage(dashboard: Dashboard, address: string) {
  const { pageId, itemId } = readAddress(address);
  const row =
    pageId === '' ? pagesWithKey(dashboard)[0] : dashboard.pages.find(({ id }) => id === pageId);
  return { row, itemId };
}

/** The page with the list of an item. If the page table stopped that page, the first page replaces it. */
function listFor(
  dashboard: Dashboard,
  row: Dashboard['pages'][number] | undefined,
  itemId: string,
) {
  if (row?.parentId === null) return itemId === '' ? undefined : row;
  return dashboard.pages.find(({ id }) => id === row?.parentId) ?? pagesWithKey(dashboard)[0];
}

/** If a person opened the dashboard at this item, there is no previous address. Then, the key opens the list. */
function backFrom(dashboard: Dashboard, trail: Trail): BackTarget | undefined {
  const { row, itemId } = readPage(dashboard, trail.at(-1) ?? '');
  const previous = trail.length > 1 ? readPage(dashboard, trail.at(-2) ?? '') : undefined;
  const page = previous?.row ?? listFor(dashboard, row, itemId);
  const id = previous?.row ? previous.itemId : '';
  if (page === undefined) return undefined;
  // 2 pages can show the same item. Then, the name of the item does not tell which page opens.
  const name = id === itemId ? undefined : moduleOf(page.id)?.nameOfItem?.(dashboard.open, id);
  return { label: name ?? page.label, address: writeAddress(page.id, id || undefined) };
}

interface AppProps {
  readonly dashboard: Dashboard;
  readonly trail: Trail;
}

export function App({ dashboard, trail }: AppProps) {
  const { label, isSample } = dashboard;
  const address = trail.at(-1) ?? '';
  const { row, itemId } = readPage(dashboard, address);
  const Page = row && moduleOf(row.id)?.Page;

  const main = useRef<HTMLElement>(null);
  const lastAddress = useRef(address);
  useEffect(() => {
    if (lastAddress.current === address) return;
    lastAddress.current = address;
    // A screen reader then starts at the new page, not at the link that a person selected.
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [address]);

  const title = row?.label ?? label('dashboard');
  const messageOf = (id: string) => <Title text={label(id)}>{title}</Title>;
  return (
    <DashboardProvider value={dashboard}>
      <LabelContext value={label}>
        <div className={css.app}>
          {isSample && <p className={join(text.label, css.sample)}>{label('sampleData')}</p>}
          <main className={css.page} ref={main} tabIndex={-1}>
            <Guard key={row?.id} address={address} message={messageOf('pageError')}>
              {Page ? (
                <Page
                  title={title}
                  itemId={itemId}
                  back={backFrom(dashboard, trail)}
                  thisPage={{
                    addressOf: (id) => writeAddress(row.id, id),
                    open: (id) => openAddress(writeAddress(row.id, id)),
                  }}
                />
              ) : (
                messageOf('notFound')
              )}
            </Guard>
          </main>
          <Navigation
            key={address}
            pages={pagesWithKey(dashboard).map(({ id, label: name, isKeyOnTelephone }) => ({
              id,
              label: name,
              address: writeAddress(id),
              isSelected: id === row?.id || id === row?.parentId,
              isKeyOnTelephone,
            }))}
          />
        </div>
      </LabelContext>
    </DashboardProvider>
  );
}
