import { sha256 } from './sha256';

/** Muhr modeli: imzolangan paytdagi xesh va kim imzolagani. Haqiqiy imzo matematikasi soddalashtirilgan. */
export interface Seal {
  digest: string;
  signer: string | null;
}
export type SealVerdict = 'valid' | 'altered' | 'unsigned';

export const sealText = (text: string, signer: string | null): Seal => ({ digest: sha256(text), signer });

export function checkSeal(text: string, seal: Seal, trustedSigner: string): SealVerdict {
  if (sha256(text) !== seal.digest) return 'altered';
  return seal.signer === trustedSigner ? 'valid' : 'unsigned';
}

export type WireNode = 'wifi' | 'site';

/** Yuborilgan parolni kim o‘qiy oladi: shifrlash yo‘lni yopadi, saytning o‘zini emas */
export const readersOf = (encrypted: boolean): WireNode[] => (encrypted ? ['site'] : ['wifi', 'site']);

export const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
