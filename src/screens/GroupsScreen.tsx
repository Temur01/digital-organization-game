import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { useAuthStore } from '../app/auth';
import { community, localDate, type GroupBoard, type GroupSummary } from '../app/community';
import { loadInvite, saveInvite } from '../app/session';
import { useGameStore } from '../app/store';
import { groups as t, shared } from '../content/uz/community';
import { Button } from '../ui/Button';
import { CodeCard, CodeForm, CommunityPage, Confirm, ErrorText, LoadState, useAction, useReply } from '../ui/Community';
import own from './community.module.css';
import styles from './extra.module.css';

const PERIODS = [7, 30, 90];

export function GroupsScreen() {
  const signedIn = useAuthStore((s) => s.status === 'signedIn');
  const openAux = useGameStore((s) => s.openAux);
  const { reply, reload } = useReply(community.groups, signedIn);
  const [open, setOpen] = useState<{ id: string; code?: string } | null>(null);

  const back = () => {
    setOpen(null);
    void reload();
  };

  return (
    <CommunityPage icon="🤝" eyebrow={t.eyebrow} title={t.title} lead={t.lead} guest={t.guest}>
      {open ? (
        <Board key={open.id} id={open.id} newCode={open.code} onBack={back} />
      ) : !reply?.ok ? (
        <LoadState error={reply?.error} onRetry={() => void reload()} />
      ) : !reply.organization ? (
        <div className={styles.notice}>
          <p>{t.needOrg}</p>
          <Button onClick={() => openAux('organization')}>{t.toOrg} →</Button>
        </div>
      ) : (
        <>
          <section aria-labelledby="groups-mine">
            <h2 id="groups-mine">{t.mine}</h2>
            {reply.groups.length === 0 ? <p className={styles.notice}>{t.empty}</p> : <GroupList items={reply.groups} onOpen={(id) => setOpen({ id })} />}
          </section>
          <div className={own.columns}>
            <CreateGroup onCreated={(id, code) => setOpen({ id, code })} />
            <JoinGroup onJoined={(id) => setOpen({ id })} />
          </div>
          <p className={styles.muted}>{t.fair}</p>
        </>
      )}
    </CommunityPage>
  );
}

function GroupList({ items, onOpen }: { items: GroupSummary[]; onOpen(id: string): void }) {
  return (
    <ul className={own.list}>
      {items.map((g) => (
        <li key={g.id} className={own.item}>
          <span className={own.itemBody}>
            <strong>{g.name}</strong>
            <span className={[own.tag, g.active ? '' : own.tagMuted].join(' ')}>{g.active ? t.active : t.ended}</span>
            <p className={styles.muted}>
              {t.dates(localDate(g.starts_at), localDate(g.ends_at))} · {t.members(g.members)}
            </p>
          </span>
          <Button variant="secondary" aria-label={`${t.open}: ${g.name}`} onClick={() => onOpen(g.id)}>
            {t.open}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function CreateGroup({ onCreated }: { onCreated(id: string, code: string): void }) {
  const id = useId();
  const pushToast = useGameStore((s) => s.pushToast);
  const { busy, error, setError, run } = useAction();
  const [name, setName] = useState('');
  const [days, setDays] = useState(30);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 2 || clean.length > 40) return setError(t.nameInvalid);
    void run(
      () => community.groupCreate(clean, days),
      (r) => {
        pushToast(t.created, 'success');
        onCreated(r.id, r.code);
      },
    );
  };
  return (
    <form className={own.panel} onSubmit={submit} noValidate aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{t.create}</h2>
      <div className={styles.field}>
        <label htmlFor={`${id}-name`}>{t.name}</label>
        <input id={`${id}-name`} type="text" value={name} maxLength={40} autoComplete="off" aria-describedby={`${id}-hint`} onChange={(e) => setName(e.target.value)} />
        <p id={`${id}-hint`} className={styles.muted}>
          {t.nameHint}
        </p>
      </div>
      <fieldset className={own.choices}>
        <legend>{t.period}</legend>
        {PERIODS.map((d) => (
          <label key={d}>
            <input type="radio" name={`${id}-days`} checked={days === d} onChange={() => setDays(d)} />
            {t.periods[d]}
          </label>
        ))}
      </fieldset>
      <p className={styles.muted}>{t.scoring}</p>
      <p className={styles.muted}>{t.visible}</p>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>
        {t.create}
      </Button>
    </form>
  );
}

function JoinGroup({ onJoined }: { onJoined(id: string): void }) {
  const pushToast = useGameStore((s) => s.pushToast);
  const { busy, error, run } = useAction();
  const [found, setFound] = useState<{ code: string; name: string; ends: string } | null>(null);
  return (
    <section className={own.panel} aria-labelledby="group-join">
      <h2 id="group-join">{t.join}</h2>
      <CodeForm
        initial={loadInvite('groups')}
        submit={shared.continue}
        busy={busy}
        error={found ? null : error}
        onSubmit={(code) => void run(() => community.groupJoin(code, false), (r) => setFound({ code, name: r.name, ends: r.ends_at }))}
      />
      {found && (
        <Confirm
          title={t.confirm(found.name)}
          text={
            <>
              <p>{t.visible}</p>
              <p>{t.scoring}</p>
              <p className={styles.muted}>
                {t.dates(localDate(new Date().toISOString()), localDate(found.ends))}. {t.fair}
              </p>
            </>
          }
          yes={t.confirmYes}
          busy={busy}
          error={error}
          onNo={() => setFound(null)}
          onYes={() =>
            void run(
              () => community.groupJoin(found.code, true),
              (r) => {
                saveInvite(null);
                pushToast(t.joined, 'success');
                onJoined(r.id);
              },
            )
          }
        />
      )}
    </section>
  );
}

type Pending = { kind: 'leave' } | { kind: 'end' } | { kind: 'remove'; member: string; name: string };

function Board({ id, newCode, onBack }: { id: string; newCode?: string; onBack(): void }) {
  const load = useCallback(() => community.groupBoard(id), [id]);
  const { reply, reload } = useReply(load);
  const syncing = useAuthStore((s) => s.syncing);
  // Navbatdagi natijalar serverga yetgach reyting yangilanadi
  useEffect(() => {
    if (!syncing) void reload();
  }, [syncing, reload]);
  return (
    <>
      <Button variant="ghost" onClick={onBack}>
        ← {t.allGroups}
      </Button>
      {reply?.ok ? <BoardView g={reply} newCode={newCode} reload={reload} onBack={onBack} /> : <LoadState error={reply?.error} onRetry={() => void reload()} />}
    </>
  );
}

function BoardView({ g, newCode, reload, onBack }: { g: GroupBoard; newCode?: string; reload(): Promise<void>; onBack(): void }) {
  const id = useId();
  const pushToast = useGameStore((s) => s.pushToast);
  const goTo = useGameStore((s) => s.goTo);
  const manage = useAction();
  const confirm = useAction();
  const [code, setCode] = useState(newCode ?? null);
  const [name, setName] = useState(g.name);
  const [pending, setPending] = useState<Pending | null>(null);
  const owner = g.role === 'owner';
  const ranked = g.eligible >= 2;

  const execute = () => {
    if (!pending) return;
    const action = pending.kind === 'leave' ? () => community.groupLeave(g.id) : pending.kind === 'end' ? () => community.groupEnd(g.id) : () => community.groupRemove(g.id, pending.member);
    void confirm.run(action, async () => {
      if (pending.kind === 'leave') {
        pushToast(t.left);
        return onBack();
      }
      setPending(null);
      await reload();
    });
  };

  return (
    <>
      <h2>
        {g.name} <span className={[own.tag, g.active ? '' : own.tagMuted].join(' ')}>{g.active ? t.active : t.ended}</span>
      </h2>
      <p>
        {t.dates(localDate(g.starts_at), localDate(g.ends_at))} · {t.members(g.members)}
      </p>
      <p className={styles.muted}>
        {t.scoring} {t.timezone}
      </p>
      {code && <CodeCard kind="groups" code={code} />}
      {!g.active && <p className={styles.notice}>{t.winner}</p>}

      <p className={own.mine} role="status">
        {ranked ? (g.me.rank ? t.myPlace(g.me.rank, g.me.points) : t.notRanked) : t.waiting(g.eligible)}
      </p>

      <h2 id={`${id}-board`}>{t.board}</h2>
      <ol className={own.list} aria-labelledby={`${id}-board`}>
        {g.rows.map((r, i) => (
          <li key={`${r.name}-${i}`} className={[own.item, r.is_me ? own.me : ''].join(' ')}>
            <span className={own.rank}>
              <span aria-hidden="true">{r.rank ?? '–'}</span>
              <span className="visually-hidden">{r.rank ? t.place(r.rank) : t.noPlace}</span>
            </span>
            <span className={own.itemBody}>
              {r.name}
              {r.is_me && <span className={own.tag}>{t.you}</span>}
              {r.owner && <span className={[own.tag, own.tagMuted].join(' ')}>{t.owner}</span>}
              {ranked && r.tied && <span className={[own.tag, own.tagMuted].join(' ')}>{t.tied}</span>}
            </span>
            {r.points !== undefined && (
              <span className={own.points}>
                {r.points} {t.points}
              </span>
            )}
            {r.member && !r.is_me && (
              <Button variant="ghost" aria-label={t.removeLabel(r.name)} onClick={() => setPending({ kind: 'remove', member: r.member!, name: r.name })}>
                {t.remove}
              </Button>
            )}
          </li>
        ))}
      </ol>
      <p className={styles.muted}>{t.fair}</p>

      {owner && (
        <section className={own.panel} aria-labelledby={`${id}-manage`}>
          <h2 id={`${id}-manage`}>{t.manage}</h2>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const clean = name.trim();
              if (clean.length < 2 || clean.length > 40) return manage.setError(t.nameInvalid);
              void manage.run(
                () => community.groupRename(g.id, clean),
                async () => {
                  pushToast(t.renamed, 'success');
                  await reload();
                },
              );
            }}
          >
            <div className={styles.field}>
              <label htmlFor={`${id}-name`}>{t.name}</label>
              <input id={`${id}-name`} type="text" value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />
            </div>
            <ErrorText>{manage.error}</ErrorText>
            <div className={styles.row}>
              <Button type="submit" variant="secondary" disabled={manage.busy}>
                {t.rename}
              </Button>
              {g.active && (
                <>
                  <Button variant="secondary" disabled={manage.busy} onClick={() => void manage.run(() => community.groupInvite(g.id), async (r) => {
                    setCode(r.code ?? null);
                    await reload();
                  })}>
                    {shared.newCode}
                  </Button>
                  {g.has_invite && (
                    <Button variant="ghost" disabled={manage.busy} onClick={() => void manage.run(() => community.groupInvite(g.id, true), async () => {
                      setCode(null);
                      pushToast(shared.revoked);
                      await reload();
                    })}>
                      {shared.revokeCode}
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => setPending({ kind: 'end' })}>
                    {t.end}
                  </Button>
                </>
              )}
            </div>
          </form>
        </section>
      )}

      <div className={styles.row}>
        {g.active && <Button onClick={() => goTo('map')}>🎯 {t.play}</Button>}
        {!owner && (
          <Button variant="ghost" disabled={manage.busy} onClick={() => void manage.run(() => community.groupReport(g.id), () => pushToast(t.reported))}>
            {t.report}
          </Button>
        )}
        <Button variant="danger" onClick={() => setPending({ kind: 'leave' })}>
          {t.leave}
        </Button>
      </div>
      {!owner && <ErrorText>{manage.error}</ErrorText>}

      {pending && (
        <Confirm
          title={pending.kind === 'leave' ? t.leaveConfirm : pending.kind === 'end' ? t.endConfirm : t.removeConfirm(pending.name)}
          yes={pending.kind === 'leave' ? t.leave : pending.kind === 'end' ? t.end : t.remove}
          danger
          busy={confirm.busy}
          error={confirm.error}
          onNo={() => {
            confirm.setError(null);
            setPending(null);
          }}
          onYes={execute}
        />
      )}
    </>
  );
}
