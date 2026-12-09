'use client';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { Check, Copy, Eye, MessageSquare, PlugZap, Radio, RefreshCw, Settings2, Square, Trash2, Video } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import {
  LIVE_DELETE_AFTER_HOURS,
  type LiveAdminState,
  type LiveDeleteAfterHours,
  type LiveSessionAdmin,
} from '@ayman/contracts/live';
import {
  createLiveAction,
  deleteLiveAction,
  refreshLiveAction,
  startConnectAction,
  transitionLiveAction,
} from './actions';
import { ChatPanel } from './chat-panel';
import { SettingsPanel } from './settings-panel';

const a = liveCopy.admin;

export type CallbackOutcome = keyof typeof a.callback;

/** How often an active broadcast's card asks again. The API paces YouTube itself. */
const POLL_MS = 15_000;

const ACTIVE = new Set<LiveSessionAdmin['status']>(['scheduled', 'waiting', 'live']);

function when(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(new Date(iso));
}

/**
 * «البث المباشر» — the whole teacher side on one screen: the channel, a new
 * broadcast, the one(s) running with the encoder's details, and the history.
 */
export function LiveStudio({
  state,
  callback,
  canPublish,
}: {
  state: LiveAdminState;
  callback: CallbackOutcome | null;
  canPublish: boolean;
}) {
  const [sessions, setSessions] = useState(state.sessions);
  const active = sessions.filter((session) => ACTIVE.has(session.status));
  const history = sessions.filter((session) => !ACTIVE.has(session.status));

  // Stable, so each card's poll interval is not restarted on every render.
  const upsert = useCallback(
    (next: LiveSessionAdmin) =>
      setSessions((current) => {
        const found = current.some((session) => session.id === next.id);
        return found ? current.map((session) => (session.id === next.id ? next : session)) : [next, ...current];
      }),
    [],
  );
  const drop = useCallback((id: string) => setSessions((list) => list.filter((session) => session.id !== id)), []);

  return (
    <div className="live">
      <header className="live-hero">
        <span className="live-hero__icon" aria-hidden="true">
          <Radio className="size-7" />
        </span>
        <div>
          <h1 className="live-hero__title">{a.title}</h1>
          <p className="live-hero__lead">{a.lead}</p>
        </div>
      </header>

      {callback ? (
        <p className={callback === 'connected' ? 'live-note live-note--ok' : 'live-note live-note--warn'} role="status">
          {a.callback[callback]}
        </p>
      ) : null}

      <ChannelCard state={state} canPublish={canPublish} />

      {state.channel && canPublish ? <CreateCard courses={state.courses} onCreated={upsert} /> : null}

      {active.length > 0 ? (
        <section className="live-section" aria-labelledby="live-active">
          <h2 id="live-active" className="live-section__title">{a.active}</h2>
          {active.map((session) => (
            <SessionCard key={session.id} session={session} canPublish={canPublish} onChange={upsert} onRemoved={drop} />
          ))}
        </section>
      ) : null}

      <section className="live-section" aria-labelledby="live-history">
        <h2 id="live-history" className="live-section__title">{a.history}</h2>
        {history.length === 0 ? <p className="live-muted">{a.historyEmpty}</p> : null}
        {history.map((session) => (
          <SessionCard key={session.id} session={session} canPublish={canPublish} onChange={upsert} onRemoved={drop} />
        ))}
      </section>
    </div>
  );
}

function ChannelCard({ state, canPublish }: { state: LiveAdminState; canPublish: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (state.channel) {
    return (
      <section className="live-card live-card--channel">
        <p className="live-channel">
          <Check className="size-5" aria-hidden="true" />
          {a.channel.connected(state.channel.title)}
        </p>
        <details className="live-first">
          <summary>{a.channel.firstTimeTitle}</summary>
          <p>{a.channel.firstTimeBody}</p>
        </details>
      </section>
    );
  }

  const connect = () =>
    start(async () => {
      setError(null);
      const result = await startConnectAction();
      if (result.ok) window.location.assign(result.data.url);
      else setError(result.message);
    });

  return (
    <section className="live-card live-card--connect">
      <h2 className="live-card__title">{a.channel.missingTitle}</h2>
      <p className="live-muted">{a.channel.missingBody}</p>
      {!state.connectConfigured ? (
        <p className="live-note live-note--warn">{a.channel.notConfigured}</p>
      ) : state.studioEnabled ? (
        <a className="live-btn live-btn--primary" href="/admin/youtube">
          <PlugZap className="size-5" aria-hidden="true" />
          {a.channel.openStudio}
        </a>
      ) : canPublish ? (
        <button type="button" className="live-btn live-btn--primary" disabled={pending} onClick={connect}>
          <PlugZap className="size-5" aria-hidden="true" />
          {pending ? a.channel.connecting : a.channel.connect}
        </button>
      ) : null}
      {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}
      <p className="live-muted live-small">{a.channel.firstTimeBody}</p>
    </section>
  );
}

function CreateCard({
  courses,
  onCreated,
}: {
  courses: LiveAdminState['courses'];
  onCreated: (session: LiveSessionAdmin) => void;
}) {
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [later, setLater] = useState(false);
  const [at, setAt] = useState('');
  const [deleteAfter, setDeleteAfter] = useState<LiveDeleteAfterHours | null>(24);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const byYear = useMemo(() => {
    const groups = new Map<number | null, typeof courses>();
    for (const course of courses) groups.set(course.year, [...(groups.get(course.year) ?? []), course]);
    return [...groups.entries()];
  }, [courses]);

  const toggle = (id: string) =>
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const submit = () => {
    if (title.trim().length < 3) return setError(a.create.needTitle);
    if (picked.length === 0) return setError(a.create.needCourse);
    let scheduledStartAt: string | null = null;
    if (later) {
      const time = at ? new Date(at) : null;
      if (!time || Number.isNaN(time.getTime()) || time.getTime() <= Date.now()) return setError(a.create.needTime);
      scheduledStartAt = time.toISOString();
    }
    setError(null);
    start(async () => {
      const result = await createLiveAction({ title: title.trim(), courseIds: picked, scheduledStartAt, deleteAfterHours: deleteAfter });
      if (!result.ok) return setError(result.message);
      onCreated(result.data);
      setTitle('');
      setPicked([]);
      setLater(false);
      setAt('');
    });
  };

  return (
    <section className="live-card" aria-labelledby="live-create">
      <h2 id="live-create" className="live-card__title">
        <Video className="size-5" aria-hidden="true" />
        {a.create.title}
      </h2>

      <label className="live-field">
        <span className="live-field__label">{a.create.name}</span>
        <input
          className="live-input"
          value={title}
          maxLength={100}
          placeholder={a.create.namePlaceholder}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <fieldset className="live-field">
        <legend className="live-field__label">{a.create.audience}</legend>
        <p className="live-muted live-small">{a.create.audienceHint}</p>
        {courses.length === 0 ? <p className="live-muted">{a.create.audienceEmpty}</p> : null}
        <div className="live-courses">
          {byYear.map(([year, list]) => (
            <div key={String(year)} className="live-courses__group">
              {list.map((course) => (
                <label key={course.id} className={picked.includes(course.id) ? 'live-chip live-chip--on' : 'live-chip'}>
                  <input type="checkbox" checked={picked.includes(course.id)} onChange={() => toggle(course.id)} />
                  {course.title}
                </label>
              ))}
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="live-field">
        <legend className="live-field__label">{a.create.when}</legend>
        <div className="live-row">
          <label className={!later ? 'live-chip live-chip--on' : 'live-chip'}>
            <input type="radio" name="live-when" checked={!later} onChange={() => setLater(false)} />
            {a.create.now}
          </label>
          <label className={later ? 'live-chip live-chip--on' : 'live-chip'}>
            <input type="radio" name="live-when" checked={later} onChange={() => setLater(true)} />
            {a.create.later}
          </label>
          {later ? (
            <input
              className="live-input live-input--time"
              type="datetime-local"
              aria-label={a.create.at}
              value={at}
              onChange={(event) => setAt(event.target.value)}
            />
          ) : null}
        </div>
      </fieldset>

      <fieldset className="live-field">
        <legend className="live-field__label">{a.create.deleteAfter}</legend>
        <div className="live-row">
          {LIVE_DELETE_AFTER_HOURS.map((hours) => (
            <label key={hours} className={deleteAfter === hours ? 'live-chip live-chip--on' : 'live-chip'}>
              <input type="radio" name="live-delete" checked={deleteAfter === hours} onChange={() => setDeleteAfter(hours)} />
              {hours === 24 ? a.create.hours24 : a.create.hours(hours)}
            </label>
          ))}
          <label className={deleteAfter === null ? 'live-chip live-chip--on' : 'live-chip'}>
            <input type="radio" name="live-delete" checked={deleteAfter === null} onChange={() => setDeleteAfter(null)} />
            {a.create.keep}
          </label>
        </div>
      </fieldset>

      {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}

      <button type="button" className="live-btn live-btn--primary live-btn--lg" disabled={pending} onClick={submit}>
        <Radio className="size-5" aria-hidden="true" />
        {pending ? a.create.working : a.create.submit}
      </button>
    </section>
  );
}

function CopyField({ label, value, secret = false }: { label: string; value: string; secret?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // A browser that refuses the clipboard still shows the text to select.
    }
  };
  return (
    <div className="live-copy">
      <span className="live-field__label">{label}</span>
      <div className="live-copy__row">
        <code className="live-copy__value live-ltr">{secret ? `${value.slice(0, 4)}••••••••${value.slice(-4)}` : value}</code>
        <button type="button" className="live-btn live-btn--soft" onClick={copy}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? a.session.copied : a.session.copy}
        </button>
      </div>
    </div>
  );
}

function SessionCard({
  session,
  canPublish,
  onChange,
  onRemoved,
}: {
  session: LiveSessionAdmin;
  canPublish: boolean;
  onChange: (session: LiveSessionAdmin) => void;
  onRemoved: (id: string) => void;
}) {
  const s = a.session;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const isActive = ACTIVE.has(session.status);
  const [chatOpen, setChatOpen] = useState(session.status === 'live');

  useEffect(() => {
    if (!isActive) return;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      const result = await refreshLiveAction(session.id);
      if (result.ok) onChange(result.data);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [isActive, onChange, session.id]);

  const run = (work: () => Promise<{ ok: true; data: LiveSessionAdmin } | { ok: false; message: string }>) =>
    start(async () => {
      setError(null);
      const result = await work();
      if (result.ok) onChange(result.data);
      else setError(result.message);
    });

  const refresh = () => run(() => refreshLiveAction(session.id));
  const goLive = () => run(() => transitionLiveAction(session.id, 'live'));
  const stop = () => {
    if (!window.confirm(s.stopConfirm)) return;
    run(() => transitionLiveAction(session.id, 'ended'));
  };
  const remove = () => {
    if (!window.confirm(s.removeConfirm)) return;
    start(async () => {
      setError(null);
      const result = await deleteLiveAction(session.id);
      if (result.ok) onRemoved(session.id);
      else setError(result.message);
    });
  };

  return (
    <article className="live-card live-session" data-status={session.status}>
      <div className="live-session__head">
        <span className="live-pill" data-status={session.status}>
          {session.status === 'live' ? <span className="live-pill__dot" aria-hidden="true" /> : null}
          {s.status[session.status]}
        </span>
        <h3 className="live-session__title">{session.title}</h3>
        {isActive ? (
          <button type="button" className="live-icon-btn" onClick={refresh} disabled={pending} aria-label={s.refresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <ul className="live-facts">
        <li>{s.audience(session.courses.map((course) => course.title).filter(Boolean).join('، '))}</li>
        {session.status === 'scheduled' && session.scheduledStartAt ? <li>{s.startsAt(when(session.scheduledStartAt))}</li> : null}
        {session.startedAt ? <li>{s.startedAt(when(session.startedAt))}</li> : null}
        {session.endedAt ? <li>{s.endedAt(when(session.endedAt))}</li> : null}
        {session.status === 'live' && session.concurrentViewers !== null ? (
          <li className="live-facts__viewers">
            <Eye className="size-4" aria-hidden="true" />
            {s.viewers(session.concurrentViewers)}
          </li>
        ) : null}
        {isActive && session.signal ? <li>{s.signal[session.signal] ?? session.signal}</li> : null}
        {session.status === 'ended' ? (
          <li>{session.scheduledDeleteAt ? s.deletesAt(when(session.scheduledDeleteAt)) : s.keeps}</li>
        ) : null}
        {session.mirror !== 'none' ? <li>{s.mirror[session.mirror]}</li> : null}
      </ul>

      {session.ingest && canPublish ? (
        <div className="live-ingest">
          <h4 className="live-ingest__title">{s.ingestTitle}</h4>
          <CopyField label={s.rtmpUrl} value={session.ingest.rtmpUrl} />
          <CopyField label={s.streamKey} value={session.ingest.streamKey} secret />
          <p className="live-muted live-small">{s.keySecret}</p>
          <ol className="live-howto">
            {s.howTo.map((step) => (
              <li key={step} className="live-ltr-mixed">{step}</li>
            ))}
          </ol>
        </div>
      ) : null}

      {session.status !== 'deleted' ? (
        <details className="live-panel" open={chatOpen} onToggle={(event) => setChatOpen(event.currentTarget.open)}>
          <summary className="live-panel__summary">
            <MessageSquare className="size-4" aria-hidden="true" />
            {a.chat.title}
          </summary>
          {/* Mounted only while open: each panel is an SSE stream (3 per account
              at most) and a «someone is watching» mark that keeps the YouTube
              poll spending. Collapsing unmounts it, which closes the stream. */}
          {chatOpen ? <ChatPanel session={session} canPublish={canPublish} /> : null}
        </details>
      ) : null}

      {canPublish && session.status !== 'deleted' ? (
        <details className="live-panel">
          <summary className="live-panel__summary">
            <Settings2 className="size-4" aria-hidden="true" />
            {a.settings.title}
          </summary>
          <SettingsPanel key={`${session.id}:${session.status}`} session={session} onChange={onChange} />
        </details>
      ) : null}

      {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}

      {canPublish ? (
        <div className="live-actions">
          {session.status === 'waiting' || session.status === 'scheduled' ? (
            <button type="button" className="live-btn live-btn--primary" disabled={pending} onClick={goLive}>
              <Radio className="size-4" aria-hidden="true" />
              {pending ? s.starting : s.start}
            </button>
          ) : null}
          {isActive ? (
            <button type="button" className="live-btn live-btn--plain" disabled={pending} onClick={stop}>
              <Square className="size-4" aria-hidden="true" />
              {pending ? s.stopping : s.stop}
            </button>
          ) : null}
          {session.status === 'ended' ? (
            <button type="button" className="live-btn live-btn--danger" disabled={pending} onClick={remove}>
              <Trash2 className="size-4" aria-hidden="true" />
              {pending ? s.removing : s.remove}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
