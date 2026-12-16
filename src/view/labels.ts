// Gives the texts of the label table to the parts.
import { createContext, useContext } from 'react';
import type { Label } from '../model/labels.ts';

export const LabelContext = createContext<Label>((id) => id);

export function useLabel(): Label {
  return useContext(LabelContext);
}
