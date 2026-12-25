import type { CaseDef } from '../../cases/types';
import { ichkiIz } from './ichki-iz';
import { kamera } from './kamera';
import { ochiqOmbor } from './ochiq-ombor';
import { soxtaMajlis } from './soxta-majlis';
import { yetkazibBeruvchi } from './yetkazib-beruvchi';

/** Osondan murakkabga */
export const CASES: CaseDef[] = [ochiqOmbor, kamera, soxtaMajlis, yetkazibBeruvchi, ichkiIz];

export const caseById = (id: string): CaseDef => {
  const found = CASES.find((c) => c.id === id);
  if (!found) throw new Error(`Noma’lum ish: ${id}`);
  return found;
};
