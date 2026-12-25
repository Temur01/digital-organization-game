import { ui } from '../content/uz/ui';
import { isDecisionDone } from '../missions/engine/missionReducer';
import type { InspectText, SimInspectView } from '../types/models';
import { Button } from '../ui/Button';
import { SimFrame } from '../ui/SimFrame';
import { ClueTarget, isFound, MarkModeToggle, useClueFinder, useMarkMode, type SimProps } from './common';
import styles from './sim.module.css';

export function clueIdsOf(view: SimInspectView): string[] {
  const all = view.blocks.flatMap((b) => (b.kind === 'table' ? b.rows : b.lines).flat()).flatMap((t) => (t.clueId ? [t.clueId] : []));
  return [...new Set(all)];
}

/** Qatorda belgi bo‘lsa, uning istalgan qismini bosish hisoblanadi — o‘yinchi aniq katakni taxmin qilmaydi */
const withRowClue = (row: InspectText[]): InspectText[] => {
  const clueId = row.find((t) => t.clueId)?.clueId;
  return row.map((t) => ({ ...t, clueId: t.clueId ?? clueId }));
};

/** Dalillarni ko‘zdan kechirish: o‘yinchi xavf belgisini oddiy tafsilotlar orasidan o‘zi topadi, keyin qaror qiladi. */
export function SimInspect({ mission, state, dispatch, onClose, view: viewId }: SimProps & { view?: string }) {
  const view = viewId ? mission.sim.inspect?.[viewId] : undefined;
  const [markMode, setMarkMode] = useMarkMode();
  const find = useClueFinder(state, dispatch);
  if (!view) return null;

  const done = isDecisionDone(state, view.decisionId);
  const clues = clueIdsOf(view);
  const found = clues.filter((id) => isFound(state, id)).length;
  const text = (t: InspectText, key: number) => (
    <ClueTarget key={key} clueId={t.clueId} markMode={markMode} found={isFound(state, t.clueId)} onFind={find}>
      {t.text}
    </ClueTarget>
  );

  return (
    <SimFrame title={view.title} icon={view.icon} onClose={onClose} toolbar={<MarkModeToggle markMode={markMode} onToggle={() => setMarkMode((m) => !m)} />}>
      <div className={styles.inspect}>
        {view.blocks.map((block, i) => (
          <section key={i} className={[styles.inspectBlock, styles[`inspect_${block.kind}`]].join(' ')}>
            {block.heading && <h3 className={styles.paneHeading}>{block.heading}</h3>}
            {block.kind === 'table' ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      {block.head.map((h) => (
                        <th key={h} scope="col">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {withRowClue(row).map((cell, c) => (
                          <td key={c}>{text(cell, c)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              block.lines.map((line, l) => (
                <p key={l} className={block.kind === 'chat' ? styles.bubble : styles.inspectLine}>
                  {withRowClue(line).map((t, k) => text(t, k))}
                </p>
              ))
            )}
          </section>
        ))}
      </div>
      <div className={styles.inspectBar}>
        <p className={styles.muted} aria-live="polite">
          🔍 {ui.sim.inspect.found(found, clues.length)}
        </p>
        {done ? (
          <p className={styles.notice}>✅ {view.doneText}</p>
        ) : (
          <Button onClick={() => dispatch({ type: 'OPEN_DECISION', decisionId: view.decisionId })}>{ui.sim.inspect.decide}</Button>
        )}
      </div>
      {markMode && !done && <p className={styles.markHint}>{ui.sim.markModeHint}</p>}
    </SimFrame>
  );
}
