// The addresses that a person opened. Thus, each page can open the previous one again.
import { readAddress } from './address.ts';

/** The last address is the one of the open page. */
export type Trail = readonly string[];

/**
 * A page without an item starts a new trail, because it has no key to go back. If a person goes back,
 * the trail becomes shorter. Thus, 2 pages cannot send the person back to each other continuously.
 */
function addToTrail(trail: Trail, address: string): Trail {
  if (address === trail.at(-1)) return trail;
  if (readAddress(address).itemId === '') return [address];
  return address === trail.at(-2) ? trail.slice(0, -1) : [...trail, address];
}

/**
 * The browser keeps the trail of each page that it opened. Thus, the trail stays correct if a person uses
 * the keys of the browser or opens the same page again. Without this trail, the address is a new one.
 */
export function readTrail(state: unknown, previous: Trail, address: string): Trail {
  const isTrail =
    Array.isArray(state) &&
    state.every((part) => typeof part === 'string') &&
    state.at(-1) === address;
  return isTrail ? state : addToTrail(previous, address);
}
