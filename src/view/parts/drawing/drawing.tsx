// Some lines with a name at each end, for example the runways of an airport.
// It is only for the eyes. Thus, the page must also show the same data as text.
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { Drawing as DrawingData } from '../../../model/runway-drawing.ts';
import css from './drawing.module.css';
import { fitLines, type Line, type Point, placeNames } from './place-names.ts';

interface Places {
  /** The drawing for which these locations are correct */
  readonly data: DrawingData | null;
  readonly lines: readonly Line[];
  /** The corner of each name, as a part of the frame. Empty if there is no space for the name. */
  readonly names: readonly (Point | null)[];
}

const NOT_KNOWN: Places = { data: null, lines: [], names: [] };

/** The position of a name as a part of the frame. The style changes it to a distance. */
const positionAt = ({ x, y }: Point) => ({ '--left': x, '--top': y }) as CSSProperties;

export function Drawing({ data }: { readonly data: DrawingData }) {
  const frame = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  // The theme and the font give the dimensions. Thus, the locations are known only after the first picture.
  const [measured, setMeasured] = useState(NOT_KNOWN);
  // If the page shows a different item, the previous locations are not correct.
  const places = measured.data === data ? measured : NOT_KNOWN;

  useEffect(() => {
    const [outside, inside, texts] = [frame.current, area.current, names.current];
    if (!outside || !inside || !texts) return;
    const elements = [...texts.children];
    const measure = () => {
      const { left, top, width, height } = outside.getBoundingClientRect();
      const box = inside.getBoundingClientRect();
      const lines = fitLines(data.lines, data, {
        left: box.left - left,
        top: box.top - top,
        right: box.right - left,
        bottom: box.bottom - top,
      });
      const sizes = elements.map((element) => element.getBoundingClientRect());
      const corners = placeNames(lines, sizes, { width, height });
      setMeasured({
        data,
        lines,
        names: corners.map((corner) => corner && { x: corner.x / width, y: corner.y / height }),
      });
    };
    // A name also changes its dimensions when its font comes.
    const sizes = new ResizeObserver(measure);
    for (const element of [outside, ...elements]) sizes.observe(element);
    return () => sizes.disconnect();
  }, [data]);

  // 2 runways can have the same name at one end. The names at the first ends are always different.
  const ends = data.lines.flatMap(([start, end]) => [
    { id: start.name, name: start.name },
    { id: start.name + end.name, name: end.name },
  ]);
  const shape = { '--width': data.width, '--height': data.height } as CSSProperties;
  return (
    <div className={css.frame} ref={frame}>
      <div className={css.area} ref={area} style={shape} />
      <svg className={css.lines} aria-hidden="true">
        {places.lines.map(([start, end], index) => (
          <line key={data.lines[index]?.[0].name} x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
        ))}
      </svg>
      <div ref={names} aria-hidden="true">
        {ends.map(({ id, name }, index) => {
          const place = places.names[index];
          return (
            <span
              key={id}
              className={css.name}
              style={place ? positionAt(place) : undefined}
              hidden={!place}
            >
              {name}
            </span>
          );
        })}
      </div>
    </div>
  );
}
