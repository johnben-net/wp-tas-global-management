// The start of the dashboard. Only this module knows the data, the model, the views, and the theme.
import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import landAddress from '../maps/land.json?url';
import selected from '../themes/selected.json';
import { openRegister } from './model/results.ts';
import type { LandFile } from './model/types.ts';
import { showTheme } from './theme/show-theme.ts';
import type { Theme } from './theme/theme.ts';
import { App } from './view/app.tsx';
import { makeDashboard } from './view/dashboard.ts';

const THEMES = import.meta.glob<Theme>('../themes/*/theme.json', { import: 'default' });
const FONTS = import.meta.glob<string>('../themes/*/*.{woff,woff2}', {
  query: '?url',
  import: 'default',
  eager: true,
});

/** `tools/register-file.ts` writes this file. The date is empty if the dashboard must use the date of the computer. */
interface RegisterFile {
  readonly files: Readonly<Record<string, string>>;
  readonly date: string | null;
}

async function readRegisterFile(): Promise<RegisterFile> {
  // The browser must ask for the newest file, because the records change frequently.
  const answer = await fetch(`${import.meta.env.BASE_URL}register.json`, { cache: 'no-cache' });
  return answer.json();
}

const folder = `../themes/${selected.theme}`;
const theme = await THEMES[`${folder}/theme.json`]?.();
if (theme === undefined) throw new Error(`There is no theme "${selected.theme}".`);
showTheme(theme, (file) => {
  const address = FONTS[`${folder}/${file}`];
  if (address === undefined) throw new Error(`There is no font "${file}".`);
  return address;
});

async function readLand(): Promise<LandFile> {
  const answer = await fetch(landAddress);
  return answer.json();
}

const { files, date } = await readRegisterFile();
const today = new Date().toISOString().slice(0, 10);
const register = openRegister(new Map(Object.entries(files)), date ?? today);
const dashboard = makeDashboard(register, { isSample: date !== null, readLand });

function onAddressChange(task: () => void) {
  window.addEventListener('hashchange', task);
  return () => window.removeEventListener('hashchange', task);
}

function Start() {
  const address = useSyncExternalStore(onAddressChange, () => window.location.hash);
  return <App dashboard={dashboard} address={address} />;
}

const root = document.getElementById('root');
if (root === null) throw new Error('The page has no element "root".');
createRoot(root).render(
  <StrictMode>
    <Start />
  </StrictMode>,
);
