import { CHARACTERS, COLLEAGUES } from '../content/characters';
import type { CharacterId, InteractiveObject } from '../types/models';

/** O‘yinchi bilan bir xil bo‘lib qolsa — shu jinsdagi ikkinchi asos */
const OTHER: Record<CharacterId, CharacterId> = { bek: 'aziz', aziz: 'bek', guli: 'malika', malika: 'guli' };

/**
 * Hamkasblarga ko‘rinish beradi: ism → asosiy rasm va doimiy kiyim.
 * O‘yinchi o‘ziga o‘xshagan odam bilan gaplashmaydi: asos mos kelib qolsa, boshqasi olinadi.
 */
export function castHotspots(hotspots: InteractiveObject[], playerArt: string): InteractiveObject[] {
  return hotspots.map((h) => {
    const colleague = h.npc && COLLEAGUES[h.npc.name];
    if (!h.npc || !colleague) return h;
    const base = CHARACTERS[colleague.base].art === playerArt ? OTHER[colleague.base] : colleague.base;
    return { ...h, npc: { ...h.npc, base, outfit: colleague.outfit, art: CHARACTERS[base].art, faceX: CHARACTERS[base].faceX } };
  });
}
