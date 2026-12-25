import { STORAGE_KEY } from '../persistence/storage';
import { useGameStore } from './store';

/** Boshqa tabda saqlangan progress shu tabga ham o‘tadi: aks holda keyingi saqlash uni o‘chirib yuborardi */
function followOtherTabs(): void {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) useGameStore.getState().reloadProgress();
  });
}

/** Olingan muhr darhol saqlanadi, «Yutuqlar» sahifasi ochilmagan bo‘lsa ham. Qoidalar alohida yuklanadi. */
export async function saveEarnedSeals(): Promise<void> {
  const { achievementsOf } = await import('../achievements/engine');
  const { progress, keepSeals } = useGameStore.getState();
  keepSeals(achievementsOf(progress).flatMap((a) => (a.earned ? [a.id] : [])));
}

export function startBackground(): void {
  followOtherTabs();
  useGameStore.subscribe(({ progress: now }, { progress: old }) => {
    if (now.missions !== old.missions || now.quizBests !== old.quizBests || now.activities !== old.activities || now.mastery !== old.mastery) {
      // Yuklanmasa, keyingi natijada yana urinadi
      saveEarnedSeals().catch(() => undefined);
    }
  });
}
