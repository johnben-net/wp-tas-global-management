// The part of the world that a person sees. A person or the page can move it.
import { areaOf, degreesFor, type Vector, type View } from './sphere.ts';

const SMALLEST_ZOOM = 0.7;
const LARGEST_ZOOM = 16;
/** The largest zoom that the page uses. Thus, a person can see where the points are. */
const LARGEST_ZOOM_FOR_POINTS = 4;
/** The farthest point is then near the edge of the frame. */
const PART_OF_FRAME = 0.85;
/** At the poles, a person cannot find a direction. */
const LARGEST_LATITUDE = 85;
/** In milliseconds */
const TIME = 650;

/** The circle that contains the full globe if the zoom is 1. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

interface State extends Frame {
  readonly latitude: number;
  readonly longitude: number;
  readonly zoom: number;
}

const between = (smallest: number, value: number, largest: number) =>
  Math.min(largest, Math.max(smallest, value));
const withLimits = (state: State): State => ({
  ...state,
  latitude: between(-LARGEST_LATITUDE, state.latitude, LARGEST_LATITUDE),
  zoom: between(SMALLEST_ZOOM, state.zoom, LARGEST_ZOOM),
});

/** Gives a state between 2 states. The part is from 0 to 1. */
function stateBetween(start: State, end: State, part: number): State {
  // Slow at the start and at the end
  const eased = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
  const at = (first: number, last: number) => first + (last - first) * eased;
  // The globe turns in the shorter direction.
  const right = ((((end.longitude - start.longitude) % 360) + 540) % 360) - 180;
  return {
    latitude: at(start.latitude, end.latitude),
    longitude: start.longitude + right * eased,
    zoom: start.zoom * (end.zoom / start.zoom) ** eased,
    x: at(start.x, end.x),
    y: at(start.y, end.y),
    radius: at(start.radius, end.radius),
  };
}

export interface Camera {
  readonly view: () => View;
  /** Puts the globe in a different location. If it is slow, a person can see the movement. */
  readonly setFrame: (frame: Frame, isSlow: boolean) => void;
  readonly drag: (right: number, down: number) => void;
  readonly zoom: (factor: number) => void;
  readonly zoomSlowly: (factor: number) => void;
  /** Moves slowly until the globe shows all these points. */
  readonly moveTo: (points: readonly Vector[]) => void;
  readonly stop: () => void;
}

export function makeCamera(onChange: () => void): Camera {
  let state: State = { latitude: 0, longitude: 0, zoom: 1, x: 0, y: 0, radius: 0 };
  /** The state at the end of the movement. */
  let end = state;
  let next = 0;
  let isFirst = true;

  const stop = () => cancelAnimationFrame(next);
  const setNow = (changes: Partial<State>) => {
    stop();
    end = withLimits({ ...end, ...changes });
    state = end;
    onChange();
  };
  const setSlowly = (changes: Partial<State>) => {
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setNow(changes);
      return;
    }
    stop();
    const start = state;
    end = withLimits({ ...end, ...changes });
    const startTime = performance.now();
    const step = (time: number) => {
      const part = between(0, (time - startTime) / TIME, 1);
      state = stateBetween(start, end, part);
      if (part < 1) next = requestAnimationFrame(step);
      onChange();
    };
    next = requestAnimationFrame(step);
  };
  const view = (): View => ({ ...state, center: state, radius: state.radius * state.zoom });

  return {
    view,
    stop,
    setFrame(frame, isSlow) {
      const isSame = frame.x === end.x && frame.y === end.y && frame.radius === end.radius;
      // The first frame has no slow movement.
      if (isSlow && !isSame && state.radius > 0) setSlowly(frame);
      else if (isSame) onChange();
      else setNow(frame);
    },
    drag(right, down) {
      setNow({
        zoom: state.zoom,
        latitude: state.latitude + degreesFor(down, view()),
        longitude: state.longitude - degreesFor(right, view()),
      });
    },
    zoom(factor) {
      const { latitude, longitude, zoom } = state;
      setNow({ latitude, longitude, zoom: zoom * factor });
    },
    zoomSlowly: (factor) => setSlowly({ zoom: end.zoom * factor }),
    moveTo(points) {
      const area = areaOf(points);
      if (area === null) return;
      // If the angle is more than 1 radian, the full globe is necessary.
      const zoom = area.angle > 1 ? 1 : PART_OF_FRAME / Math.sin(area.angle);
      const changes = { ...area.center, zoom: between(1, zoom, LARGEST_ZOOM_FOR_POINTS) };
      if (isFirst) setNow(changes);
      else setSlowly(changes);
      isFirst = false;
    },
  };
}
