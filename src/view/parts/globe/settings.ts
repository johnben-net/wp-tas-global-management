// Reads the numbers of the globe from the theme. Thus, the theme also applies to the movements and the drawing.

export function readSettings(element: Element) {
  const style = getComputedStyle(element);
  const read = (name: string) => Number(style.getPropertyValue(name));
  return {
    smallestZoom: read('--globe-smallest-zoom'),
    largestZoom: read('--globe-largest-zoom'),
    largestZoomForPoints: read('--globe-largest-zoom-for-points'),
    partOfFrame: read('--globe-part-of-frame'),
    largestLatitude: read('--globe-largest-latitude'),
    movementTime: read('--globe-movement-time'),
    keyZoom: read('--globe-key-zoom'),
    keyDrag: read('--globe-key-drag'),
    wheelSpeed: read('--globe-wheel-speed'),
    smallestDrag: read('--globe-smallest-drag'),
    gridSpace: read('--globe-grid-space'),
    gridLatitude: read('--globe-grid-latitude'),
    lineStep: read('--globe-line-step'),
    landDetail: read('--globe-land-detail'),
    smallestIsland: read('--globe-smallest-island'),
    symbolSquare: read('--symbol-square'),
  };
}

/** The schema of a theme gives the function of each number. */
export type GlobeSettings = ReturnType<typeof readSettings>;
