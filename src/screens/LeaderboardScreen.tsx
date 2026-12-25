import { Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useAuthStore } from '../app/auth';
import { useGameStore } from '../app/store';
import { weekOf } from '../app/week';
import { groups } from '../content/uz/community';
import { board as t } from '../content/uz/leaderboard';
import { supabase, type LeaderboardRow } from '../lib/supabase';
import { Button } from '../ui/Button';
import { TrainingPage } from '../ui/ops/TrainingPage';
import styles from './leaderboard.module.css';

type View = 'week' | 'all';
type Board = LeaderboardRow[] | 'error' | 'missing';

const VIEWS: View[] = ['week', 'all'];
const TOP = 20;

async function fetchBoard(view: View): Promise<Board> {
  const { data, error } =
    view === 'week' ? await supabase!.rpc('get_weekly_leaderboard', { limit_count: TOP }) : await supabase!.rpc('get_leaderboard', { limit_count: 100 });
  // PGRST202 — funksiya serverda yo‘q: migratsiya hali qo‘llanmagan
  if (error) return view === 'week' && error.code === 'PGRST202' ? 'missing' : 'error';
  return ((data as LeaderboardRow[] | null) ?? []).map((r) => ({ ...r, rank: Number(r.rank), points: Number(r.points), stars: Number(r.stars) }));
}

function standing(rows: LeaderboardRow[], view: View): string {
  const i = rows.findIndex((r) => r.is_me);
  const me = rows[i];
  if (!me) return t.notListed[view];
  if (me.rank === 1) return rows.some((r) => !r.is_me && r.rank === 1) ? t.tiedFirst(me.points) : t.first(me.points);
  // Oldingi o‘rin ma’lum bo‘lsagina farqni aytamiz: ro‘yxatdan tashqaridagi qatorda orada boshqalar bor
  const above = rows.slice(0, i).findLast((r) => r.rank < me.rank);
  return above && me.rank <= TOP + 1 ? t.place(me.rank, above.points - me.points) : t.placeOnly(me.rank);
}

function BoardTable({ rows, view }: { rows: LeaderboardRow[]; view: View }) {
  const top = rows.slice(0, TOP);
  const mine = rows.slice(TOP).find((r) => r.is_me);
  const row = (r: LeaderboardRow, key: string, apart = false) => (
    <tr key={key} className={[r.is_me ? styles.me : '', r.rank <= 3 ? styles.top : '', apart ? styles.apart : ''].join(' ')}>
      <td className={styles.rank}>{r.rank}</td>
      <th scope="row" className={styles.name}>
        <span className={styles.nameText}>{r.display_name}</span>
        {r.is_me && <span className={styles.you}>{t.you}</span>}
      </th>
      <td className={styles.stars}>
        <Star size="0.9em" aria-hidden="true" /> {r.stars}
      </td>
      <td className={styles.points}>{r.points}</td>
    </tr>
  );
  return (
    <table className={styles.table}>
      <caption className={styles.srOnly}>{t.caption[view]}</caption>
      <thead>
        <tr>
          <th scope="col" className={styles.rank}>
            {t.columns.rank}
          </th>
          <th scope="col">{t.columns.name}</th>
          <th scope="col" className={styles.stars}>
            {t.columns.stars}
          </th>
          <th scope="col" className={styles.points}>
            {t.columns.points}
          </th>
        </tr>
      </thead>
      <tbody>
        {top.map((r, i) => row(r, String(i)))}
        {mine && row(mine, 'me', true)}
      </tbody>
    </table>
  );
}

export function LeaderboardScreen() {
  const status = useAuthStore((s) => s.status);
  const syncing = useAuthStore((s) => s.syncing);
  const closeAux = useGameStore((s) => s.closeAux);
  const openAux = useGameStore((s) => s.openAux);
  const goTo = useGameStore((s) => s.goTo);
  const [view, setView] = useState<View>('week');
  const [boards, setBoards] = useState<Partial<Record<View, Board>>>({});
  const [now, setNow] = useState(() => Date.now());
  const tabs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});
  const week = weekOf(now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Haftalik funksiya yo‘q bo‘lsa, shu bo‘limning o‘zida umumiy reyting ko‘rsatiladi
  const fallback = view === 'week' && boards.week === 'missing';
  const shown: View = fallback ? 'all' : view;

  const load = useCallback(async (which: View) => {
    if (!supabase) return;
    const result = await fetchBoard(which);
    setBoards((b) => ({ ...b, [which]: result }));
  }, []);

  // Sinxronlash tugaganda va yangi hafta boshlanganda ham yangilanadi
  useEffect(() => {
    if (!syncing) void load(shown);
  }, [load, shown, syncing, week.start]);

  const retry = () => {
    setBoards((b) => ({ ...b, [shown]: undefined }));
    void load(shown);
  };

  const onKey = (e: KeyboardEvent) => {
    const i = VIEWS.indexOf(view);
    const next = { ArrowRight: VIEWS[(i + 1) % 2], ArrowLeft: VIEWS[(i + 1) % 2], Home: VIEWS[0], End: VIEWS[1] }[e.key];
    if (!next) return;
    e.preventDefault();
    setView(next);
    tabs.current[next]?.focus();
  };

  const data = boards[shown];

  return (
    <TrainingPage
      title={t.title}
      lead={t.lead}
      onBack={closeAux}
      backLabel={t.back}
      aside={
        <Button variant="secondary" onClick={() => openAux('groups')}>
          {groups.title}
        </Button>
      }
    >
      {!supabase ? (
        <div className={styles.notice}>
          <p>{t.notConfigured}</p>
          <p>{t.offline}</p>
          <Button onClick={() => goTo('hub')}>{t.toHub}</Button>
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.main}>
            <div className={styles.bar}>
              <div role="tablist" aria-label={t.tabsLabel} className={styles.tabs}>
                {VIEWS.map((v) => (
                  <button
                    key={v}
                    ref={(el) => {
                      tabs.current[v] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`board-tab-${v}`}
                    aria-controls="board-panel"
                    aria-selected={view === v}
                    tabIndex={view === v ? 0 : -1}
                    className={styles.tab}
                    onClick={() => setView(v)}
                    onKeyDown={onKey}
                  >
                    {t.tabs[v]}
                  </button>
                ))}
              </div>
              <p className={styles.period}>
                {shown === 'week' ? (
                  <>
                    <strong>{t.range(week)}</strong>
                    <span>{t.timeLeft(week.end - now)}</span>
                  </>
                ) : (
                  <span>{t.allPeriod}</span>
                )}
              </p>
            </div>

            <div role="tabpanel" id="board-panel" aria-labelledby={`board-tab-${view}`} tabIndex={0} className={styles.panel}>
              {fallback && (
                <p className={styles.fallback} role="status">
                  {t.weeklyMissing}
                </p>
              )}
              {status === 'guest' ? (
                <div className={styles.standing}>
                  <p>{t.guest}</p>
                  <Button onClick={() => openAux('auth')}>{t.signIn}</Button>
                </div>
              ) : (
                status === 'signedIn' && Array.isArray(data) && data.length > 0 && <p className={styles.standing}>{standing(data, shown)}</p>
              )}
              {data === undefined ? (
                <p className={styles.state} role="status">
                  {t.loading}
                </p>
              ) : typeof data === 'string' ? (
                <div className={styles.state} role="alert">
                  <p>{t.error}</p>
                  <Button variant="secondary" onClick={retry}>
                    {t.retry}
                  </Button>
                </div>
              ) : data.length === 0 ? (
                <div className={styles.state}>
                  <p>{t.empty[shown]}</p>
                  <Button onClick={() => goTo('hub')}>{t.toHub}</Button>
                </div>
              ) : (
                <BoardTable rows={data} view={shown} />
              )}
            </div>
          </section>

          <aside className={styles.rules} aria-labelledby="board-rules">
            <h2 id="board-rules">{t.rulesTitle}</h2>
            <dl>
              {t.rules[shown].map((r) => (
                <div key={r.what}>
                  <dt>{r.what}</dt>
                  <dd>{r.worth}</dd>
                </div>
              ))}
            </dl>
            <p>{t.rulesNote[shown]}</p>
            <p>{t.privacy}</p>
          </aside>
        </div>
      )}
    </TrainingPage>
  );
}
