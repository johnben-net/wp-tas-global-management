// Connects the camera, the gestures, and the drawings of one globe.
import type { GlobeData } from '../../../model/globe-data.ts';
import type { LandFile } from '../../../model/types.ts';
import { makeCamera } from './camera.ts';
import { drawPoints, type PointOnGlobe, pointAt, type VisiblePoint } from './draw-points.ts';
import { drawWorld, gridOf, makeLandPattern } from './draw-world.ts';
import { startGestures } from './gestures.ts';
import { readLand } from './land.ts';
import { readPens, type Surface } from './pens.ts';
import { readSettings } from './settings.ts';
import { greatCircle, type Vector, vectorOf } from './sphere.ts';

interface Layers {
  readonly showsBorders: boolean;
  readonly showsNames: boolean;
}

export interface GlobeElements {
  /** The gestures are in this element. The canvas has the same dimensions. */
  readonly map: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  /** The globe is in the center of this element. The panels are not above it. */
  readonly center: HTMLElement;
  readonly pens: Element;
}

export interface GlobeControl {
  readonly show: (data: GlobeData, layers: Layers) => void;
  readonly setLand: (file: LandFile) => void;
  readonly makeLarger: () => void;
  readonly makeSmaller: () => void;
  readonly close: () => void;
}

export function makeGlobe(
  { map, canvas, center, pens: penElement }: GlobeElements,
  onSelect: (id: string) => void,
): GlobeControl {
  /** Empty if the browser cannot draw. Then, the other items of the page continue to operate. */
  const context = canvas.getContext('2d');
  let settings = readSettings(penElement);
  let grid = gridOf(settings);
  let surface: Surface | null = null;
  let landPattern: CanvasPattern | null = null;
  let landFor: ReturnType<typeof readLand> | null = null;
  let scene: (GlobeData & Layers) | null = null;
  let points: readonly PointOnGlobe[] = [];
  let routes: readonly (readonly Vector[])[] = [];
  let stops: readonly Vector[] = [];
  let visible: readonly VisiblePoint[] = [];
  let next = 0;
  let isClosed = false;

  const draw = () => {
    cancelAnimationFrame(next);
    next = 0;
    if (surface === null || scene === null) return;
    const { context, pixels, width, height } = surface;
    const view = camera.view();
    context.setTransform(pixels, 0, 0, pixels, 0, 0);
    context.clearRect(0, 0, width, height);
    const land = landFor?.(view.radius, settings) ?? null;
    const { showsBorders } = scene;
    drawWorld(surface, view, { grid, land, landPattern, showsBorders, routes, stops });
    visible = drawPoints(surface, view, points, scene);
  };
  /** Many changes before the subsequent frame of the screen make only one drawing. */
  const drawLater = () => {
    if (next === 0 && !isClosed) next = requestAnimationFrame(draw);
  };
  const camera = makeCamera(() => settings, drawLater);

  const measure = () => {
    if (context === null) return;
    const pixels = window.devicePixelRatio;
    const pens = readPens(penElement);
    settings = readSettings(penElement);
    grid = gridOf(settings);
    const { left, top, width, height } = map.getBoundingClientRect();
    const box = center.getBoundingClientRect();
    const size = { width: Math.round(width * pixels), height: Math.round(height * pixels) };
    const hasNewSize = canvas.width !== size.width || canvas.height !== size.height;
    // A new dimension also removes the picture. Thus, do not set the same one again.
    if (hasNewSize) Object.assign(canvas, size);
    surface = { context, width, height, pixels, pens, settings };
    landPattern = makeLandPattern(surface);
    const [symbol = 0] = pens.symbol.distances;
    const frame = {
      x: box.left - left + box.width / 2,
      y: box.top - top + box.height / 2,
      radius: Math.max(1, Math.min(box.width, box.height) / 2 - symbol),
    };
    // If the canvas stays the same, a panel opened or closed. Then, the globe moves slowly.
    camera.setFrame(frame, !hasNewSize);
    // The browser shows the canvas before the subsequent frame. Without this drawing, it is empty.
    if (hasNewSize) draw();
  };
  const sizes = new ResizeObserver(measure);
  for (const element of [map, center]) sizes.observe(element);
  // The theme writes its values in the style of this element. A different screen can have more pixels.
  const theme = new MutationObserver(measure);
  theme.observe(document.documentElement, { attributeFilter: ['style'] });
  window.addEventListener('resize', measure);
  // The fonts can come after the first picture.
  document.fonts.ready.then(drawLater);
  measure();

  const idAt = (location: { readonly x: number; readonly y: number }) =>
    surface && pointAt(visible, surface.pens, location);
  const stopGestures = startGestures(map, () => settings, {
    drag: camera.drag,
    zoom: camera.zoom,
    select(location) {
      const id = idAt(location);
      if (id !== null) onSelect(id);
    },
    point(location) {
      map.toggleAttribute('data-on-point', idAt(location) !== null);
    },
  });

  return {
    show(data, layers) {
      points = data.points.map((point) => ({ ...point, vector: vectorOf(point.position) }));
      routes = data.lines.map(({ from, to }) =>
        greatCircle(vectorOf(from), vectorOf(to), settings.lineStep),
      );
      const ends = data.lines.flatMap(({ from, to }) => [from, to]);
      stops = [...new Map(ends.map((end) => [JSON.stringify(end), end])).values()].map(vectorOf);
      const isNewTarget = data.target.id !== scene?.target.id;
      scene = { ...data, ...layers };
      if (isNewTarget) camera.moveTo(data.target.positions.map(vectorOf));
      drawLater();
    },
    setLand(file) {
      landFor = readLand(file);
      drawLater();
    },
    makeLarger: () => camera.zoomSlowly(settings.keyZoom),
    makeSmaller: () => camera.zoomSlowly(1 / settings.keyZoom),
    close() {
      isClosed = true;
      camera.stop();
      cancelAnimationFrame(next);
      sizes.disconnect();
      theme.disconnect();
      window.removeEventListener('resize', measure);
      stopGestures();
    },
  };
}
