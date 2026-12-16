// Geometry on a sphere with the radius 1.
import { DEGREES_IN_HALF_CIRCLE } from '../../../constants.ts';
import type { Position } from '../../../model/globe-data.ts';

/** The z axis goes to the north pole. */
export interface Vector {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const RADIANS = Math.PI / DEGREES_IN_HALF_CIRCLE;

export function vectorOf({ latitude, longitude }: Position): Vector {
  const [up, right] = [latitude * RADIANS, longitude * RADIANS];
  const width = Math.cos(up);
  return { x: width * Math.cos(right), y: width * Math.sin(right), z: Math.sin(up) };
}

export function distance(a: Vector, b: Vector): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function angleBetween(a: Vector, b: Vector): number {
  return 2 * Math.asin(Math.min(1, distance(a, b) / 2));
}

/** The shortest line between 2 points. Each of its straight parts has a maximum length in degrees. */
export function greatCircle(from: Vector, to: Vector, step: number): readonly Vector[] {
  const angle = angleBetween(from, to);
  if (angle === 0) return [from];
  const parts = Math.max(2, Math.ceil(angle / (step * RADIANS)));
  return Array.from({ length: parts + 1 }, (_, index) => {
    const first = Math.sin((1 - index / parts) * angle) / Math.sin(angle);
    const second = Math.sin((index / parts) * angle) / Math.sin(angle);
    return {
      x: from.x * first + to.x * second,
      y: from.y * first + to.y * second,
      z: from.z * first + to.z * second,
    };
  });
}

/** The position between all points, and the angle from it to the farthest point. */
export function areaOf(points: readonly Vector[]): { center: Position; angle: number } | null {
  const sum = points.reduce((a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), {
    x: 0,
    y: 0,
    z: 0,
  });
  const length = Math.hypot(sum.x, sum.y, sum.z);
  if (length === 0) return null;
  const center = { x: sum.x / length, y: sum.y / length, z: sum.z / length };
  return {
    center: {
      latitude: Math.asin(center.z) / RADIANS,
      longitude: Math.atan2(center.y, center.x) / RADIANS,
    },
    angle: Math.max(...points.map((point) => angleBetween(center, point))),
  };
}

/** The location of the globe on the canvas, and the position at its center. */
export interface View {
  readonly center: Position;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
  /** More than 0 if the point is on the side that a person sees. */
  readonly depth: number;
}

export type Projection = (point: Vector) => ScreenPoint;

export function projectionOf({ center, x, y, radius }: View): Projection {
  const [up, right] = [center.latitude * RADIANS, center.longitude * RADIANS];
  const [sinUp, cosUp] = [Math.sin(up), Math.cos(up)];
  const [sinRight, cosRight] = [Math.sin(right), Math.cos(right)];
  return (point) => {
    const near = cosRight * point.x + sinRight * point.y;
    return {
      x: x + radius * (cosRight * point.y - sinRight * point.x),
      y: y - radius * (cosUp * point.z - sinUp * near),
      depth: cosUp * near + sinUp * point.z,
    };
  };
}

/** The angle, in degrees, for a movement on the screen. */
export function degreesFor(movement: number, { radius }: View): number {
  return movement / radius / RADIANS;
}
