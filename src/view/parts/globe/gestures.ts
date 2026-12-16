// Changes the movements of fingers, a mouse, a wheel, and keys into movements of the globe.
import type { GlobeSettings } from './settings.ts';

interface Point {
  readonly x: number;
  readonly y: number;
}

export interface GestureTasks {
  readonly drag: (right: number, down: number) => void;
  readonly zoom: (factor: number) => void;
  readonly select: (point: Point) => void;
  readonly point: (point: Point) => void;
}

/** Each key shows more of the area in its direction. Thus, the globe moves in the other direction. */
const KEYS: Readonly<Record<string, readonly [right: number, down: number]>> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Gives a function that stops the gestures. */
export function startGestures(
  element: HTMLElement,
  settings: () => GlobeSettings,
  { drag, zoom, select, point }: GestureTasks,
): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  const fingers = new Map<number, Point>();
  let start: Point | null = null;

  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const { left, top } = element.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  };

  element.addEventListener(
    'pointerdown',
    (event) => {
      // The other buttons of a mouse open the menu of the browser.
      if (event.button !== 0 || event.ctrlKey) return;
      element.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, pointOf(event));
      start = fingers.size === 1 ? pointOf(event) : null;
    },
    { signal },
  );
  element.addEventListener(
    'pointermove',
    (event) => {
      const now = pointOf(event);
      // If the browser opened a menu, it did not tell that the button is free.
      if (event.buttons === 0) fingers.delete(event.pointerId);
      const before = fingers.get(event.pointerId);
      if (before === undefined) {
        point(now);
        return;
      }
      if (start !== null && distance(start, now) < settings().smallestDrag) return;
      start = null;
      fingers.set(event.pointerId, now);
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
      if (other === undefined) drag(now.x - before.x, now.y - before.y);
      else zoom(distance(now, other) / Math.max(1, distance(before, other)));
    },
    { signal },
  );
  element.addEventListener(
    'pointerup',
    (event) => {
      fingers.delete(event.pointerId);
      if (start !== null) select(start);
      start = null;
    },
    { signal },
  );
  element.addEventListener(
    'pointercancel',
    (event) => {
      fingers.delete(event.pointerId);
      start = null;
    },
    { signal },
  );
  element.addEventListener(
    'wheel',
    (event) => {
      // If the page is higher than the screen, the wheel moves the page.
      if (document.documentElement.scrollHeight > window.innerHeight) return;
      event.preventDefault();
      zoom(Math.exp(-event.deltaY * settings().wheelSpeed));
    },
    { signal, passive: false },
  );
  element.addEventListener(
    'keydown',
    (event) => {
      const movement = KEYS[event.key];
      if (movement === undefined) return;
      event.preventDefault();
      const [right, down] = movement.map((direction) => direction * settings().keyDrag);
      drag(right ?? 0, down ?? 0);
    },
    { signal },
  );
  return () => stop.abort();
}
