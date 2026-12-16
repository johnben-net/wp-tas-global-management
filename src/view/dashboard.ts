// The register for the pages. Only the pages use this module. The parts get their data from the pages.
import { createContext, useContext } from 'react';
import { find, rowsOn } from '../model/register.ts';
import type { OpenRegister } from '../model/results.ts';
import type { LandFile, PageRow } from '../model/types.ts';
import { openAddress, writeAddress } from './address.ts';
import { type Label, putValues } from './labels.ts';

/** What each page gets. It does not know its name or the page that opens it. */
export interface PageProps {
  readonly title: string;
  /** Empty if the page has no item. */
  readonly itemId: string;
  /** The page that opens this page. */
  readonly back: { readonly label: string; readonly address: string | undefined } | undefined;
}

interface Start {
  /** True if the data is made for tests. */
  readonly isSample: boolean;
  /** The land areas of the globe. Only a page with a globe reads them. */
  readonly readLand: () => Promise<LandFile>;
}

export interface Dashboard extends Start {
  readonly open: OpenRegister;
  /** The pages in use, in their sequence. */
  readonly pages: readonly PageRow[];
  readonly label: Label;
  limit(id: string): number;
  /** Gives no address if the page is not in use. Then, show usual text, not a link. */
  addressOf(pageId: string, itemId?: string): string | undefined;
  /** Opens a page if it is in use. If possible, use a link. */
  openPage(pageId: string, itemId?: string): void;
}

export function makeDashboard(open: OpenRegister, start: Start): Dashboard {
  const { register, results } = open;
  const pages = rowsOn(register, 'pages', results.date).sort((a, b) => a.sequence - b.sequence);
  const addressOf = (pageId: string, itemId?: string) =>
    pages.some(({ id }) => id === pageId) ? writeAddress(pageId, itemId) : undefined;
  return {
    ...start,
    open,
    pages,
    label: (id, values) => putValues(find(register, 'labels', id)?.label ?? id, values),
    limit: (id) => find(register, 'limits', id)?.value ?? Number.POSITIVE_INFINITY,
    addressOf,
    openPage(pageId, itemId) {
      const address = addressOf(pageId, itemId);
      if (address !== undefined) openAddress(address);
    },
  };
}

const DashboardContext = createContext<Dashboard | null>(null);

export const DashboardProvider = DashboardContext.Provider;

export function useDashboard(): Dashboard {
  const dashboard = useContext(DashboardContext);
  if (dashboard === null) throw new Error('A page is not in the dashboard.');
  return dashboard;
}
