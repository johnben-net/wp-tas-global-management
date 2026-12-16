// The start of the dashboard. Only this module knows the data, the model, the views, and the theme.
import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import landAddress from '../maps/land.json?url';
import selected from '../themes/selected.json';
import { REGISTER_FILE, type RegisterFile } from './model/register-file.ts';
import { openRegister } from './model/results.ts';
import { dateOf } from './model/time.ts';
import type { LandFile } from './model/types.ts';
import { showTheme } from './theme/show-theme.ts';
import { type ThemeFile, themeOf } from './theme/theme.ts';
import { App } from './view/app.tsx';
import { makeDashboard } from './view/dashboard.ts';
import { readTrail, type Trail } from './view/trail.ts';

const THEMES = import.meta.glob<ThemeFile>('../themes/*/theme.json', {
  import: 'default',
  eager: true,
});
const FONTS = import.meta.glob<string>('../themes/*/*.woff*', {
  query: '?url',
  import: 'default',
  eager: true,
});

async function readRegisterFile(): Promise<RegisterFile> {
  // The browser must ask for the newest file, because the records change frequently.
  const answer = await fetch(`${import.meta.env.BASE_URL}${REGISTER_FILE}`, { cache: 'no-cache' });
  return answer.json();
}

const theme = themeOf(selected.theme, (id) => THEMES[`../themes/${id}/theme.json`]);
if (theme === undefined) throw new Error(`There is no theme "${selected.theme}".`);
showTheme(theme, (file) => {
  const address = FONTS[`../themes/${file}`];
  if (address === undefined) throw new Error(`There is no font "${file}".`);
  return address;
});

async function readLand(): Promise<LandFile> {
  const answer = await fetch(landAddress);
  return answer.json();
}

const { files, date } = await readRegisterFile();
const today = dateOf(new Date().toISOString());
const register = openRegister(new Map(Object.entries(files)), date ?? today);
const dashboard = makeDashboard(register, { isSample: date !== null, readLand });

// The last part of the address in the browser gives the page and the item, for example "#/airline/lusovia".
let trail: Trail = [];

/** The browser gives the state of a page again if a person goes back to it, or opens it again. */
function updateTrail(): void {
  trail = readTrail(window.history.state, trail, window.location.hash);
  window.history.replaceState(trail, '');
}
updateTrail();

function onAddressChange(task: () => void) {
  const change = () => {
    updateTrail();
    task();
  };
  window.addEventListener('hashchange', change);
  return () => window.removeEventListener('hashchange', change);
}

function Start() {
  return <App dashboard={dashboard} trail={useSyncExternalStore(onAddressChange, () => trail)} />;
}

const root = document.getElementById('root');
if (root === null) throw new Error('The page has no element "root".');
createRoot(root).render(
  <StrictMode>
    <Start />
  </StrictMode>,
);
