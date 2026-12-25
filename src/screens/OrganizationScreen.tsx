import { useCallback, useId, useState, type FormEvent } from 'react';
import { community, localDate, type OrgMembership } from '../app/community';
import { loadInvite, saveInvite } from '../app/session';
import { useAuthStore } from '../app/auth';
import { useGameStore } from '../app/store';
import { org as t, shared } from '../content/uz/community';
import { MISSION_LIST } from '../missions/data';
import { Button } from '../ui/Button';
import { CodeCard, CodeForm, CommunityPage, Confirm, ErrorText, LoadState, useAction, useReply } from '../ui/Community';
import own from './community.module.css';
import styles from './extra.module.css';

export function OrganizationScreen() {
  const signedIn = useAuthStore((s) => s.status === 'signedIn');
  const { reply, reload } = useReply(community.orgState, signedIn);
  return (
    <CommunityPage icon="🏢" eyebrow={t.eyebrow} title={t.title} lead={t.lead} guest={t.guest}>
      {!reply?.ok ? (
        <LoadState error={reply?.error} onRetry={() => void reload()} />
      ) : reply.membership ? (
        <Membership data={reply.membership} reload={reload} />
      ) : reply.exists ? (
        <Join reload={reload} />
      ) : (
        <p className={styles.notice}>{t.missing}</p>
      )}
    </CommunityPage>
  );
}

function Join({ reload }: { reload(): Promise<void> }) {
  const closeAux = useGameStore((s) => s.closeAux);
  const pushToast = useGameStore((s) => s.pushToast);
  const { busy, error, run } = useAction();
  const [found, setFound] = useState<{ code: string; name: string } | null>(null);
  return (
    <section aria-labelledby="org-join">
      <h2 id="org-join">{t.join}</h2>
      <CodeForm
        initial={loadInvite('organization')}
        submit={shared.continue}
        busy={busy}
        error={found ? null : error}
        onSubmit={(code) => void run(() => community.orgJoin(code, false), (r) => setFound({ code, name: r.name }))}
      >
        <Button variant="ghost" onClick={closeAux}>
          {t.skip}
        </Button>
      </CodeForm>
      {found && (
        <Confirm
          title={t.confirm(found.name)}
          text={<p>{t.confirmText}</p>}
          yes={t.confirmYes}
          busy={busy}
          error={error}
          onNo={() => setFound(null)}
          onYes={() =>
            void run(
              () => community.orgJoin(found.code, true),
              async () => {
                saveInvite(null);
                pushToast(t.joined, 'success');
                await reload();
              },
            )
          }
        />
      )}
    </section>
  );
}

function Membership({ data, reload }: { data: OrgMembership; reload(): Promise<void> }) {
  const pushToast = useGameStore((s) => s.pushToast);
  const leave = useAction();
  const consent = useAction();
  const [leaving, setLeaving] = useState(false);
  const a = t.analytics;
  return (
    <>
      <div className={own.mine}>
        🏢 {data.name}
        {data.short_name && ` (${data.short_name})`}
        <span className={own.tag}>{data.role === 'admin' ? t.admin : t.member}</span>
        <p className={styles.muted}>{t.since(localDate(data.joined_at))}</p>
      </div>

      <section className={own.panel} aria-labelledby="org-analytics">
        <h2 id="org-analytics">{a.heading}</h2>
        {data.reporting_enabled ? (
          <>
            <ul>
              <li>{a.who}</li>
              <li>{a.includes}</li>
              <li>{a.excludes}</li>
              <li>{a.minimum(data.min_cohort)}</li>
            </ul>
            <p className={styles.muted}>{a.purpose}</p>
            <label className={own.check}>
              <input
                type="checkbox"
                checked={data.analytics_opt_in}
                disabled={consent.busy}
                onChange={(e) => {
                  const next = e.target.checked;
                  void consent.run(
                    () => community.orgSetAnalytics(next),
                    async () => {
                      await reload();
                      pushToast(a.saved, 'success');
                    },
                  );
                }}
              />
              {a.toggle}
            </label>
            <ErrorText>{consent.error}</ErrorText>
          </>
        ) : (
          <p>{a.off}</p>
        )}
      </section>

      {data.admin && <Admin data={data} admin={data.admin} reload={reload} />}

      <div className={styles.row}>
        <Button variant="danger" onClick={() => setLeaving(true)}>
          {t.leave}
        </Button>
      </div>
      {leaving && (
        <Confirm
          title={t.leaveConfirm}
          text={<p>{t.leaveText}</p>}
          yes={t.leave}
          danger
          busy={leave.busy}
          error={leave.error}
          onNo={() => {
            leave.setError(null);
            setLeaving(false);
          }}
          onYes={() =>
            void leave.run(community.orgLeave, async () => {
              pushToast(t.left);
              await reload();
            })
          }
        />
      )}
    </>
  );
}

function Admin({ data, admin, reload }: { data: OrgMembership; admin: NonNullable<OrgMembership['admin']>; reload(): Promise<void> }) {
  const id = useId();
  const pushToast = useGameStore((s) => s.pushToast);
  const settings = useAction();
  const invite = useAction();
  const moderation = useAction();
  const [name, setName] = useState(data.name);
  const [shortName, setShortName] = useState(data.short_name ?? '');
  const [cohort, setCohort] = useState(String(data.min_cohort));
  const [reporting, setReporting] = useState(data.reporting_enabled);
  const [code, setCode] = useState<string | null>(null);
  const s = t.settings;

  const save = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(cohort);
    if (name.trim().length < 2 || name.trim().length > 80 || shortName.trim().length > 20 || !Number.isInteger(n) || n < 5 || n > 50) return settings.setError(s.invalid);
    void settings.run(
      () => community.orgUpdate(name.trim(), shortName.trim(), reporting, n),
      async () => {
        await reload();
        pushToast(s.saved, 'success');
      },
    );
  };

  return (
    <>
      <div className={own.columns}>
        <section className={own.panel} aria-labelledby={`${id}-invite`}>
          <h2 id={`${id}-invite`}>{t.invite.heading}</h2>
          <p>
            {t.invite.members(admin.members)}. {admin.invite_expires_at ? t.invite.active(localDate(admin.invite_expires_at)) : t.invite.none}
          </p>
          {code && <CodeCard kind="organization" code={code} />}
          <ErrorText>{invite.error}</ErrorText>
          <p className={styles.muted}>{shared.newCodeHint}</p>
          <div className={styles.row}>
            <Button
              variant="secondary"
              disabled={invite.busy}
              onClick={() =>
                void invite.run(community.orgInvite, async (r) => {
                  setCode(r.code ?? null);
                  await reload();
                })
              }
            >
              {shared.newCode}
            </Button>
            {admin.invite_expires_at && (
              <Button
                variant="ghost"
                disabled={invite.busy}
                onClick={() =>
                  void invite.run(
                    () => community.orgInvite(true),
                    async () => {
                      setCode(null);
                      pushToast(shared.revoked);
                      await reload();
                    },
                  )
                }
              >
                {shared.revokeCode}
              </Button>
            )}
          </div>
        </section>

        <form className={own.panel} onSubmit={save} noValidate aria-labelledby={`${id}-settings`}>
          <h2 id={`${id}-settings`}>{s.heading}</h2>
          <div className={styles.field}>
            <label htmlFor={`${id}-name`}>{s.name}</label>
            <input id={`${id}-name`} type="text" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor={`${id}-short`}>{s.shortName}</label>
            <input id={`${id}-short`} type="text" value={shortName} maxLength={20} onChange={(e) => setShortName(e.target.value)} />
          </div>
          <label className={own.check}>
            <input type="checkbox" checked={reporting} onChange={(e) => setReporting(e.target.checked)} />
            {s.reporting}
          </label>
          <p className={styles.muted}>{s.reportingHint}</p>
          <div className={styles.field}>
            <label htmlFor={`${id}-cohort`}>{s.cohort}</label>
            <input id={`${id}-cohort`} type="text" inputMode="numeric" maxLength={2} value={cohort} onChange={(e) => setCohort(e.target.value)} />
          </div>
          <ErrorText>{settings.error}</ErrorText>
          <Button type="submit" disabled={settings.busy}>
            {s.save}
          </Button>
        </form>
      </div>

      {admin.reported_groups.length > 0 && (
        <section aria-labelledby={`${id}-reported`}>
          <h2 id={`${id}-reported`}>{t.reported.heading}</h2>
          <ul className={own.list}>
            {admin.reported_groups.map((g) => (
              <li key={g.id} className={own.item}>
                <span className={own.itemBody}>
                  <strong>{g.name}</strong> · {t.reported.count(g.reports)}
                </span>
                <Button
                  variant="secondary"
                  disabled={moderation.busy}
                  onClick={() =>
                    void moderation.run(
                      () => community.orgResetGroupName(g.id),
                      async () => {
                        pushToast(t.reported.done);
                        await reload();
                      },
                    )
                  }
                >
                  {t.reported.reset}
                </Button>
              </li>
            ))}
          </ul>
          <ErrorText>{moderation.error}</ErrorText>
        </section>
      )}

      {data.reporting_enabled && <Report />}
    </>
  );
}

const TOPIC = new Map<string, string>(MISSION_LIST.map((m) => [m.id, m.topicLabel]));

function Report() {
  const r = t.report;
  const [days, setDays] = useState(30);
  const load = useCallback(() => community.orgReport(days), [days]);
  const { reply, reload } = useReply(load);
  const value = (n: number | undefined) => (n === undefined ? r.tooFew : `${n}%`);
  return (
    <section aria-labelledby="org-report">
      <h2 id="org-report">{r.heading}</h2>
      <p className={styles.muted}>{r.note}</p>
      <fieldset className={own.choices}>
        <legend>{r.period}</legend>
        {[30, 90, 365].map((d) => (
          <label key={d}>
            <input type="radio" name="report-days" checked={days === d} onChange={() => setDays(d)} />
            {r.periods[d]}
          </label>
        ))}
      </fieldset>
      {!reply?.ok ? (
        <LoadState error={reply?.error} onRetry={() => void reload()} />
      ) : reply.suppressed ? (
        <p className={styles.notice}>{r.suppressed(reply.min_cohort)}</p>
      ) : (
        <>
          <p>{r.range(localDate(reply.since!), localDate(reply.until!))}</p>
          <ul className={own.stats}>
            {[
              [r.participants, r.atLeast(reply.participants_at_least ?? 0)],
              [r.missionPassed, value(reply.mission?.passed)],
              [r.missionScore, value(reply.mission?.score)],
              [r.quizScore, value(reply.quiz?.correct)],
            ].map(([label, v]) => (
              <li key={label}>
                <span>{label}</span>
                <strong>{v}</strong>
              </li>
            ))}
          </ul>
          <h2>{r.topics}</h2>
          {reply.by_mission?.length ? (
            <Bars rows={reply.by_mission.map((m) => [TOPIC.get(m.mission_id) ?? m.mission_id, m.score])} />
          ) : (
            <p className={styles.muted}>{r.noTopics}</p>
          )}
          {(reply.trend?.length ?? 0) > 1 && (
            <>
              <h2>{r.trend}</h2>
              <Bars rows={reply.trend!.map((m) => [m.month.split('-').reverse().join('.'), m.score])} />
            </>
          )}
        </>
      )}
    </section>
  );
}

function Bars({ rows }: { rows: [string, number][] }) {
  return (
    <ul className={own.bars}>
      {rows.map(([label, score]) => (
        <li key={label}>
          <span>{label}</span>
          <strong>{score}%</strong>
          <span className={own.track} aria-hidden="true">
            <span style={{ width: `${score}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
