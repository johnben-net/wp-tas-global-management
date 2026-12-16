// The frame of the dashboard. It finds the page for an address, and an error in a page stays in that page.
import './base.css';
import { Component, type ComponentType, type ReactNode, useEffect, useRef } from 'react';
import { readAddress } from './address.ts';
import css from './app.module.css';
import { type Dashboard, DashboardProvider, type PageProps } from './dashboard.ts';
import { LabelContext } from './labels.ts';
import { Navigation } from './parts/navigation.tsx';
import { Title } from './parts/title.tsx';

type PageModule = { readonly Page: ComponentType<PageProps> };

/** Each file in this folder is one page. The row in the page table has the same name. */
const MODULES = import.meta.glob<PageModule>('./pages/*.tsx', { eager: true });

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

interface AppProps {
  readonly dashboard: Dashboard;
  /** The last part of the address in the browser, for example "#/airline/lusovia". */
  readonly address: string;
}

export function App({ dashboard, address }: AppProps) {
  const { pages, label, addressOf, isSample } = dashboard;
  const keys = pages.filter(({ parentId }) => parentId === null);
  const { pageId, itemId } = readAddress(address);
  const row = pageId === '' ? keys[0] : pages.find(({ id }) => id === pageId);
  const parent = pages.find(({ id }) => id === row?.parentId);
  const back = parent && { label: parent.label, address: addressOf(parent.id) };
  const Page = row && MODULES[`./pages/${row.id}.tsx`]?.Page;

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
          {isSample && <p className={css.sample}>{label('sampleData')}</p>}
          <main className={css.page} ref={main} tabIndex={-1}>
            <Guard key={row?.id} address={address} message={messageOf('pageError')}>
              {Page ? <Page title={title} itemId={itemId} back={back} /> : messageOf('notFound')}
            </Guard>
          </main>
          <Navigation
            key={address}
            label={label('pages')}
            more={label('more')}
            pages={keys.map(({ id, label: name, isKeyOnTelephone }) => ({
              id,
              label: name,
              address: addressOf(id),
              isSelected: id === row?.id || id === row?.parentId,
              isKeyOnTelephone,
            }))}
          />
        </div>
      </LabelContext>
    </DashboardProvider>
  );
}
