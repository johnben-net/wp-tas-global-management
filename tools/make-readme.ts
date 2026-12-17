// Writes the credits of all sources into `README.md`. Use `npm run readme` after each change of a source.
import { readFileSync, writeFileSync } from 'node:fs';
import { README, withCredits } from './readme.ts';

writeFileSync(README, withCredits(readFileSync(README, 'utf8')));
