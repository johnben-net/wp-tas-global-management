// The register for the pages. Only the pages use this module. The parts get their data from the pages.
import { createContext, useContext } from 'react';
import { find, rowsOn } from '../model/register.ts';
import type { OpenRegister } from '../model/results.ts';
import type { PageRow } from '../model/types.ts';
import { writeAddress } from './address.ts';
import { type Label, putValues } from './labels.ts';

/** What each page gets. It does not know its name or the page that opens it. */
export interface PageProps {
  readonly title: string;
  /** Empty if the page has no item. */
  readonly itemId: string;
  /** The page that opens this page. */
  readonly back: { readonly label: string; readonly address: string | undefined } | undefined;
}

export interface Dashboard {
  readonly open: OpenRegister;
  /** True if the data is made for tests. */
  readonly isSample: boolean;
  /** The pages in use, in their sequence. */
  readonly pages: readonly PageRow[];
  readonly label: Label;
  limit(id: string): number;
  /** Gives no address if the page is not in use. Then, show usual text, not a link. */
  addressOf(pageId: string, itemId?: string): string | undefined;
}

export function makeDashboard(open: OpenRegister, isSample: boolean): Dashboard {
  const { register, results } = open;
  const pages = rowsOn(register, 'pages', results.date).sort((a, b) => a.sequence - b.sequence);
  return {
    open,
    isSample,
    pages,
    label: (id, values) => putValues(find(register, 'labels', id)?.label ?? id, values),
    limit: (id) => find(register, 'limits', id)?.value ?? Number.POSITIVE_INFINITY,
    addressOf: (pageId, itemId) =>
      pages.some(({ id }) => id === pageId) ? writeAddress(pageId, itemId) : undefined,
  };
}

const DashboardContext = createContext<Dashboard | null>(null);

export const DashboardProvider = DashboardContext.Provider;

export function useDashboard(): Dashboard {
  const dashboard = useContext(DashboardContext);
  if (dashboard === null) throw new Error('A page is not in the dashboard.');
  return dashboard;
}
