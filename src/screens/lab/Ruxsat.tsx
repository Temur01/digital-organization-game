import { Check, CircleAlert, CircleCheck, Eye, Minus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { ACCESS_TASKS, FREE_BOARD, type AccessTask } from '../../content/lab/ruxsat';
import { lab } from '../../content/uz/lab';
import { auditAccess, cycleCell, gradeAccess, startGrid, type AccessBoard, type AccessGrid, type AccessProblem } from '../../lab/access';
import { Button } from '../../ui/Button';
import type { Experiment, StageProps } from './experiment';
import shared from './lab.module.css';
import styles from './ruxsat.module.css';

const t = lab.ruxsat;
const LEVEL_ICONS = [Minus, Eye, Pencil];

interface MatrixProps {
  board: AccessBoard;
  grid: AccessGrid;
  onChange(grid: AccessGrid): void;
  disabled?: boolean;
  /** Oqibatlar ochilganda belgilanadi */
  problems?: AccessProblem[];
}

function Matrix({ board, grid, onChange, disabled, problems }: MatrixProps) {
  const labels = board.max === 1 ? t.binary : t.levels;
  return (
    <table className={styles.matrix} data-cols={board.cols.length}>
      <caption className="visually-hidden">{t.caption}</caption>
      <thead>
        <tr>
          <th scope="col">{board.corner}</th>
          {board.cols.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {board.rows.map((row, r) => {
          const stuck = problems?.some((p) => p.row === r && p.type === 'miss');
          return (
            <tr key={row.name}>
              <th scope="row">
                <strong>{row.name}</strong> <span>{row.role}</span>
                <span className={styles.job}>{row.job}</span>
                {problems && row.cells.some((cell) => cell.need > 0) && (
                  <span className={styles.state} data-stuck={stuck || undefined}>
                    {stuck ? <CircleAlert size="1.1em" aria-hidden="true" /> : <CircleCheck size="1.1em" aria-hidden="true" />}
                    {stuck ? t.stuck : t.works}
                  </span>
                )}
              </th>
              {board.cols.map((col, c) => {
                const level = grid[r]![c]!;
                const problem = problems?.find((p) => p.row === r && p.col === c);
                const Icon = board.max === 1 && level === 1 ? Check : LEVEL_ICONS[level]!;
                return (
                  <td key={col}>
                    <button
                      type="button"
                      className={styles.cell}
                      data-level={board.max === 1 && level === 1 ? 2 : level}
                      data-problem={problem?.type}
                      disabled={disabled}
                      aria-label={t.cell(row.name, col, labels[level]!) + (problem ? `. ${t[problem.type]}` : '')}
                      onClick={() => onChange(cycleCell(board, grid, r, c))}
                    >
                      <Icon size="1.15em" aria-hidden="true" />
                      <span>{labels[level]}</span>
                      {problem && <em>{t.short[problem.type]}</em>}
                    </button>
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Consequences({ board, problems }: { board: AccessBoard; problems: AccessProblem[] }) {
  if (!problems.length)
    return (
      <p className={shared.readout} data-tone="right">
        <CircleCheck size="1.3em" aria-hidden="true" /> {t.ready}
      </p>
    );
  return (
    <ul className={styles.log}>
      {problems.map((p) => (
        <li key={`${p.row}-${p.col}`} data-type={p.type}>
          <span>
            {t[p.type]}: {board.rows[p.row]!.name}, {board.cols[p.col]}
          </span>
          {p.text}
        </li>
      ))}
    </ul>
  );
}

function Free() {
  const board = FREE_BOARD;
  const [grid, setGrid] = useState(() => startGrid(board));
  const problems = auditAccess(board, grid);
  const missing = problems.filter((p) => p.type === 'miss').length;
  const fill = (level: 0 | 2) => setGrid(board.rows.map((r) => r.cells.map(() => level)));
  return (
    <div className={styles.bench}>
      <div>
        <Matrix board={board} grid={grid} onChange={setGrid} problems={problems} />
        <div className={shared.actions}>
          <Button variant="secondary" onClick={() => fill(2)}>
            {t.openAll}
          </Button>
          <Button variant="secondary" onClick={() => fill(0)}>
            {t.closeAll}
          </Button>
        </div>
        <p className={shared.note}>{t.howLevels}</p>
      </div>
      <section className={styles.side}>
        <h2>{t.log}</h2>
        <p role="status">{problems.length ? t.counts(missing, problems.length - missing) : t.ready}</p>
        {problems.length > 0 && <Consequences board={board} problems={problems} />}
      </section>
    </div>
  );
}

function Stage({ task, answer, onChange, settled }: StageProps<AccessTask, AccessGrid>) {
  const problems = settled ? auditAccess(task.board, answer) : undefined;
  return (
    <>
      <Matrix board={task.board} grid={answer} onChange={onChange} disabled={settled} problems={problems} />
      {problems ? <Consequences board={task.board} problems={problems} /> : <p className={shared.note}>{task.board.max === 1 ? t.howBinary : t.howLevels}</p>}
    </>
  );
}

export const ruxsat: Experiment<AccessTask, AccessGrid> = {
  id: 'ruxsat',
  tasks: ACCESS_TASKS,
  initial: (task) => startGrid(task.board),
  ready: () => true,
  grade: (task, grid) => gradeAccess(task.board, grid),
  outcome: (task, grid, settled) => {
    // Yakunda oqibatlar ro‘yxati jadval ostida to‘liq turadi
    if (settled) return '';
    const [first, ...rest] = auditAccess(task.board, grid);
    return first ? `${t.after(rest.length + 1)} ${first.text}` : '';
  },
  Stage,
  Free,
};
