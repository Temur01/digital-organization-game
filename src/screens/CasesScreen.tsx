import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../app/store';
import { buildCaseResult, closeCase, createCase, type CaseState } from '../cases/engine';
import { loadCaseSessions, saveCaseSessions, type CaseSessions } from '../cases/session';
import type { CaseId } from '../cases/types';
import { caseById, CASES } from '../content/cases';
import { cases as t } from '../content/uz/cases';
import { TrainingPage } from '../ui/ops/TrainingPage';
import { CaseList } from './cases/CaseList';
import { CasePlay } from './cases/CasePlay';

/** Yopilgan ish ro‘yxatda «davom etmoqda» bo‘lib turmasin */
function dropClosed(s: CaseSessions): CaseSessions {
  const cases = { ...s.cases };
  for (const def of CASES) if (cases[def.id]?.phase === 'debrief') delete cases[def.id];
  return { active: null, cases };
}

export function CasesScreen() {
  const finishActivity = useGameStore((s) => s.finishActivity);
  const [sessions, setSessions] = useState<CaseSessions>(() => loadCaseSessions(CASES, Date.now()));
  const latest = useRef(sessions);
  latest.current = sessions;

  useEffect(() => saveCaseSessions(sessions), [sessions]);
  // Boshqa sahifaga o‘tilganda yopilgan ish qayta ochilmaydi
  useEffect(
    () => () => {
      const { active, cases } = latest.current;
      if (active && cases[active]?.phase === 'debrief') saveCaseSessions(dropClosed(latest.current));
    },
    [],
  );

  const open = (id: CaseId, fresh: boolean) =>
    setSessions((s) => ({ active: id, cases: { ...s.cases, [id]: (!fresh && s.cases[id]) || createCase(caseById(id), Math.random, Date.now()) } }));
  const update = (next: CaseState) => setSessions((s) => ({ ...s, cases: { ...s.cases, [next.caseId]: next } }));

  const state = sessions.active && sessions.cases[sessions.active];
  if (!state) {
    return (
      <TrainingPage key="list" title={t.title} lead={t.lead}>
        <CaseList running={sessions.cases} onOpen={open} />
      </TrainingPage>
    );
  }

  const def = caseById(state.caseId);
  const close = () => {
    const closed = closeCase(state);
    if (closed === state) return;
    update(closed);
    finishActivity(buildCaseResult(def, closed, Date.now()));
  };
  return (
    <CasePlay
      key={`${def.id}-${state.startedAt}`}
      def={def}
      state={state}
      onChange={update}
      onClose={close}
      onRestart={() => open(def.id, true)}
      onLeave={() => setSessions(dropClosed)}
    />
  );
}
