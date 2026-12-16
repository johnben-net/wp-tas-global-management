// A globe with airports and routes. A person can turn it, make it larger, and select an airport.
// A screen reader cannot read it. Thus, the page must also show the same data as text.
import { type ReactNode, useEffect, useRef } from 'react';
import type { GlobeData } from '../../../model/globe-data.ts';
import type { LandFile } from '../../../model/types.ts';
import congestion from '../../styles/congestion.module.css';
import { join } from '../../styles/join.ts';
import { Key } from '../key.tsx';
import { type GlobeControl, makeGlobe } from './control.ts';
import css from './globe.module.css';
import { PENS } from './pens.ts';

interface GlobeProps {
  /** The contents of the globe, for a screen reader. */
  readonly label: string;
  readonly larger: string;
  readonly smaller: string;
  readonly readLand: () => Promise<LandFile>;
  readonly data: GlobeData;
  readonly showsBorders: boolean;
  readonly showsNames: boolean;
  readonly onSelect?: (id: string) => void;
  /** If true, the globe uses all the height of the page. */
  readonly isFull?: boolean;
  /** More keys near the keys of the globe */
  readonly keys?: ReactNode;
  readonly legend?: ReactNode;
  /** The panels at the 2 sides of the globe. On a narrow screen, they are below it. */
  readonly start?: ReactNode;
  readonly end?: ReactNode;
}

export function Globe(props: GlobeProps) {
  const { label, larger, smaller, readLand, data, showsBorders, showsNames, onSelect } = props;
  const { isFull = false, keys, legend, start, end } = props;
  const map = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const center = useRef<HTMLDivElement>(null);
  const pens = useRef<SVGSVGElement>(null);
  const globe = useRef<GlobeControl>(null);
  // The globe starts only one time. Thus, it must find the newest task here.
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    if (!map.current || !canvas.current || !center.current || !pens.current) return;
    const elements = {
      map: map.current,
      canvas: canvas.current,
      center: center.current,
      pens: pens.current,
    };
    const control = makeGlobe(elements, (id) => select.current?.(id));
    globe.current = control;
    // Without the land, the globe continues to show the airports and the routes.
    readLand().then(control.setLand, () => undefined);
    return control.close;
  }, [readLand]);

  useEffect(() => globe.current?.show(data, { showsBorders, showsNames }));

  return (
    <div className={join(css.globe, isFull && css.full)}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The arrow keys turn the globe. */}
      <div className={css.map} ref={map} role="application" aria-label={label} tabIndex={0}>
        <canvas className={css.canvas} ref={canvas} />
        <svg className={css.pens} ref={pens} aria-hidden="true">
          {PENS.map((name) => (
            <path key={name} className={join(css[name] ?? css.level, congestion[name])} />
          ))}
        </svg>
      </div>
      <div className={css.center} ref={center} />
      <div className={css.keys}>
        {keys}
        <Key label={larger} onSelect={() => globe.current?.makeLarger()}>
          <span className={css.larger} />
        </Key>
        <Key label={smaller} onSelect={() => globe.current?.makeSmaller()}>
          <span className={css.smaller} />
        </Key>
      </div>
      {legend && <div className={css.legend}>{legend}</div>}
      {end && <div className={css.end}>{end}</div>}
      {start && <div className={css.start}>{start}</div>}
    </div>
  );
}
