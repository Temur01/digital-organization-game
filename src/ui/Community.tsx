import { useCallback, useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { useAuthStore } from '../app/auth';
import { inviteLink, type CommunityError, type Reply } from '../app/community';
import { useScreenHeading } from '../app/hooks';
import { useGameStore } from '../app/store';
import { communityErrors, shared as t } from '../content/uz/community';
import { supabase } from '../lib/supabase';
import styles from '../screens/extra.module.css';
import own from '../screens/community.module.css';
import { Button } from './Button';
import { Modal } from './Modal';

/** Yuklash holati: `undefined` — yuklanmoqda */
export function useReply<T>(load: () => Promise<Reply<T>>, enabled = true) {
  const [reply, setReply] = useState<Reply<T>>();
  const reload = useCallback(async () => {
    setReply(await load());
  }, [load]);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void load().then((r) => alive && setReply(r));
    return () => {
      alive = false;
    };
  }, [load, enabled]);
  return { reply, reload };
}

/** Bitta amal: tugma ikki marta bosilmaydi, xato matni shu yerda chiqadi */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async <T,>(action: () => Promise<Reply<T>>, onOk: (r: { ok: true } & T) => void | Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await action();
    setBusy(false);
    if (r.ok) await onOk(r);
    else setError(communityErrors[r.error] ?? communityErrors.network);
  };
  return { busy, error, setError, run };
}

export function CommunityPage({ icon, eyebrow, title, lead, guest, children }: { icon: string; eyebrow: string; title: string; lead: string; guest: string; children: ReactNode }) {
  const heading = useScreenHeading<HTMLHeadingElement>();
  const status = useAuthStore((s) => s.status);
  const openAux = useGameStore((s) => s.openAux);
  const closeAux = useGameStore((s) => s.closeAux);
  return (
    <main className={styles.page}>
      <section className={[styles.card, own.page].join(' ')}>
        <span className={styles.pill}>
          {icon} {eyebrow}
        </span>
        <h1 ref={heading} tabIndex={-1} className={styles.heroHeading}>
          {title}
        </h1>
        <p className={styles.lead}>{lead}</p>
        {!supabase ? (
          <p className={styles.notice}>{communityErrors.not_installed}</p>
        ) : status === 'loading' ? (
          <p role="status">{t.loading}</p>
        ) : status !== 'signedIn' ? (
          <div className={styles.notice}>
            <p>{guest}</p>
            <div className={styles.row}>
              <Button onClick={() => openAux('auth')}>{t.signIn}</Button>
              <Button variant="secondary" onClick={closeAux}>
                {t.asGuest}
              </Button>
            </div>
          </div>
        ) : (
          children
        )}
        <div className={styles.cardFooter}>
          <Button variant="ghost" onClick={closeAux}>
            ← {t.back}
          </Button>
        </div>
      </section>
    </main>
  );
}

export function LoadState({ error, onRetry }: { error?: CommunityError; onRetry(): void }) {
  if (!error)
    return (
      <p className={styles.muted} role="status">
        {t.loading}
      </p>
    );
  return (
    <div className={styles.notice} role="alert">
      <p>{communityErrors[error]}</p>
      {error === 'network' && (
        <Button variant="secondary" onClick={onRetry}>
          {t.retry}
        </Button>
      )}
    </div>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  return children ? (
    <p className={styles.serverError} role="alert">
      {children}
    </p>
  ) : null;
}

export function CodeForm({ initial, submit, busy, error, onSubmit, children }: { initial: string; submit: string; busy: boolean; error: string | null; onSubmit(code: string): void; children?: ReactNode }) {
  const id = useId();
  const [code, setCode] = useState(initial);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) onSubmit(code.trim());
  };
  return (
    <form onSubmit={send} noValidate>
      <div className={styles.field}>
        <label htmlFor={id}>{t.code}</label>
        <input id={id} type="text" className={own.code} value={code} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby={`${id}-hint`} onChange={(e) => setCode(e.target.value)} />
        <p id={`${id}-hint`} className={styles.muted}>
          {t.codeHint}
        </p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className={styles.row}>
        <Button type="submit" disabled={busy || !code.trim()}>
          {submit}
        </Button>
        {children}
      </div>
    </form>
  );
}

/** Yangi yaratilgan kod: faqat bir marta ko‘rinadi */
export function CodeCard({ kind, code }: { kind: 'groups' | 'organization'; code: string }) {
  const pushToast = useGameStore((s) => s.pushToast);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(kind, code));
      pushToast(t.copied, 'success');
    } catch {
      pushToast(t.copyFailed);
    }
  };
  return (
    <div className={own.codeCard} role="status">
      <strong className={own.codeText}>
        {code.slice(0, 5)}-{code.slice(5)}
      </strong>
      <Button onClick={() => void copy()}>{t.copyLink}</Button>
      <p className={styles.muted}>{t.codeOnce}</p>
    </div>
  );
}

export function Confirm({ title, text, yes, danger, busy, error, onYes, onNo }: { title: string; text?: ReactNode; yes: string; danger?: boolean; busy: boolean; error: string | null; onYes(): void; onNo(): void }) {
  return (
    <Modal title={title} onEscape={onNo}>
      {text}
      <ErrorText>{error}</ErrorText>
      <div className={styles.row}>
        <Button variant="ghost" onClick={onNo} autoFocusTarget>
          {t.cancel}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onYes}>
          {yes}
        </Button>
      </div>
    </Modal>
  );
}
