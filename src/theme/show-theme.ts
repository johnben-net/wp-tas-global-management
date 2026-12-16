// Puts a theme on the page, and changes its values when the screen changes.
import { namesOf, type Screen, type Theme, typesOfScreen } from './theme.ts';

const HIGH_CONTRAST = '(prefers-contrast: more)';

function readScreen(): Screen {
  return {
    width: window.innerWidth,
    pixels: window.devicePixelRatio,
    highContrast: window.matchMedia(HIGH_CONTRAST).matches,
  };
}

/** `addressOf` gives the address of a font file. */
export function showTheme(theme: Theme, addressOf: (file: string) => string): void {
  const { style, dataset } = document.documentElement;
  const show = () => {
    const screen = readScreen();
    for (const [name, value] of namesOf(theme, screen)) style.setProperty(name, value);
    dataset.screen = typesOfScreen(theme, screen);
  };
  for (const { name, file } of theme.fonts)
    document.fonts.add(new FontFace(name, `url("${addressOf(file)}")`));
  style.colorScheme = theme.colorScheme;
  show();
  // The browser also sends this event when the dashboard moves to a screen with different pixels.
  window.addEventListener('resize', show);
  window.matchMedia(HIGH_CONTRAST).addEventListener('change', show);
}
