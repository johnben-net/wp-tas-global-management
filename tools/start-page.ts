// Writes the texts of the label table into `index.html`. The browser shows this page before it has the register.
import type { Plugin } from 'vite';
import { namesInText, putValues, readLabels } from '../src/model/labels.ts';
import { readFiles } from './read-files.ts';

export function startPage(): Plugin {
  return {
    name: 'start-page',
    transformIndexHtml(page) {
      const label = readLabels(readFiles('.'));
      return putValues(page, Object.fromEntries(namesInText(page).map((id) => [id, label(id)])));
    },
  };
}
