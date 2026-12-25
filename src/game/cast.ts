import { CHARACTERS } from '../content/characters';
import type { InteractiveObject } from '../types/models';

const ALTERNATES = [CHARACTERS.bek, CHARACTERS.guli];

/** O‘yinchi o‘ziga o‘xshagan hamkasb bilan gaplashmasin: rasm bir xil bo‘lsa, o‘sha jinsdagi boshqa qahramon rasmi olinadi */
export function castHotspots(hotspots: InteractiveObject[], playerArt: string): InteractiveObject[] {
  return hotspots.map((h) => {
    if (!h.npc?.art || h.npc.art !== playerArt) return h;
    const [man, woman] = ALTERNATES;
    const other = h.npc.voice === 'female' ? woman! : man!;
    return { ...h, npc: { ...h.npc, art: other.art, faceX: other.faceX } };
  });
}
