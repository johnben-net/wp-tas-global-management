// The register for the pages. Only the pages use this module. The parts get their data from the pages.
import { createContext, useContext } from 'react';
import type { Label } from '../model/labels.ts';
import { type LimitId, limitOf } from '../model/limits.ts';
import { rowsInSequence } from '../model/register.ts';
import type { OpenRegister } from '../model/results.ts';
import type { LandFile, LinkedKind, PageRow } from '../model/types.ts';
import { openAddress, writeAddress } from './address.ts';
import type { BackTarget } from './parts/back.tsx';
import { makeTexts, type Texts } from './texts.ts';

/** The data that each page gets. It does not know its name or the previous page. */
export interface PageProps {
  readonly title: string;
  /** Empty if the page has no item. */
  readonly itemId: string;
  /** The previous page or item. Empty for a page without an item. */
  readonly back: BackTarget | undefined;
  /** For a page that selects its items, for example the map. */
  readonly thisPage: {
    addressOf(itemId: string): string;
    open(itemId: string): void;
  };
}

/** A page that can show one item also exports this function. The key to go back shows the name. */
export type NameOfItem = (open: OpenRegister, itemId: string) => string | undefined;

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
  readonly texts: Texts;
  limit(id: LimitId): number;
  /**
   * The page table selects the page. Thus, a page does not know which page opens an item. If no page
   * opens it, there is no address. Then, show usual text, not a link.
   */
  addressOf(kind: LinkedKind, itemId: string): string | undefined;
  /** Opens an item if a page shows it. If possible, use a link. */
  openItem(kind: LinkedKind, itemId: string): void;
}

export function makeDashboard(open: OpenRegister, start: Start): Dashboard {
  const { register, results } = open;
  const pages = rowsInSequence(register, 'pages', results.date);
  const addressOf = (kind: LinkedKind, itemId: string) => {
    const page = pages.find(({ opens }) => opens.includes(kind));
    return page && writeAddress(page.id, itemId);
  };
  return {
    ...start,
    open,
    pages,
    label: register.label,
    texts: makeTexts(register),
    limit: (id) => limitOf(register, id)?.value ?? Number.POSITIVE_INFINITY,
    addressOf,
    openItem(kind, itemId) {
      const address = addressOf(kind, itemId);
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
