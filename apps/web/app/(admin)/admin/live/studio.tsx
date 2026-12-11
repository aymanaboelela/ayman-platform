'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import {
  BookPlus,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FlaskConical,
  ImageUp,
  Megaphone,
  MessageSquare,
  PlugZap,
  Radio,
  RefreshCw,
  Settings2,
  Square,
  Trash2,
  Video,
} from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import {
  LIVE_AD_BREAK_SECONDS,
  LIVE_CATEGORIES,
  LIVE_DEFAULT_CATEGORY,
  LIVE_DELETE_AFTER_HOURS,
  LIVE_DESCRIPTION_MAX_BYTES,
  LIVE_LANGUAGES,
  utf8Bytes,
  type LiveAdminState,
  type LiveDeleteAfterHours,
  type LiveLanguage,
  type LiveSessionAdmin,
} from '@ayman/contracts/live';
import {
  adBreakAction,
  createLiveAction,
  deleteLiveAction,
  saveLessonAction,
  refreshLiveAction,
  startConnectAction,
  transitionLiveAction,
} from './actions';
import { AudiencePicker, NEW_AUDIENCE, audiencePayload, audienceProblem, type AudienceValue } from './audience-picker';
import { ChatPanel } from './chat-panel';
import { PlaylistPicker } from './playlist-picker';
import { SettingsPanel } from './settings-panel';
import { THUMBNAIL_MAX_BYTES, uploadThumbnail } from './thumbnail-upload';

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

      {state.channel && canPublish ? (
        <CreateCard
          courses={state.courses}
          template={state.descriptionTemplate}
          defaultDescription={state.defaultDescription}
          onCreated={upsert}
        />
      ) : null}

      {active.length > 0 ? (
        <section className="live-section" aria-labelledby="live-active">
          <h2 id="live-active" className="live-section__title">{a.active}</h2>
          {active.map((session) => (
            <SessionCard key={session.id} session={session} courses={state.courses} mirrorEnabled={state.mirrorEnabled} canPublish={canPublish} onChange={upsert} onRemoved={drop} />
          ))}
        </section>
      ) : null}

      <section className="live-section" aria-labelledby="live-history">
        <h2 id="live-history" className="live-section__title">{a.history}</h2>
        {history.length === 0 ? <p className="live-muted">{a.historyEmpty}</p> : null}
        {history.map((session) => (
          <SessionCard key={session.id} session={session} courses={state.courses} mirrorEnabled={state.mirrorEnabled} canPublish={canPublish} onChange={upsert} onRemoved={drop} />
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
  template,
  defaultDescription,
  onCreated,
}: {
  courses: LiveAdminState['courses'];
  template: string;
  defaultDescription: string;
  onCreated: (session: LiveSessionAdmin) => void;
}) {
  const c = a.create;
  const t = a.settings;
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState<AudienceValue>(NEW_AUDIENCE);
  const [later, setLater] = useState(false);
  const [at, setAt] = useState('');
  const [deleteAfter, setDeleteAfter] = useState<LiveDeleteAfterHours | null>(24);
  const [description, setDescription] = useState(template);
  const [privacy, setPrivacy] = useState<'unlisted' | 'public'>('unlisted');
  const [test, setTest] = useState(false);
  const [madeForKids, setMadeForKids] = useState(false);
  const [categoryId, setCategoryId] = useState<string>(LIVE_DEFAULT_CATEGORY);
  const [tags, setTags] = useState('');
  const [language, setLanguage] = useState<LiveLanguage>('ar');
  const [playlistId, setPlaylistId] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () => {
    if (title.trim().length < 3) return setError(c.needTitle);
    if (/[<>]/.test(title) || /[<>]/.test(description)) return setError(a.errors.angleBrackets);
    if (utf8Bytes(description) > LIVE_DESCRIPTION_MAX_BYTES) return setError(a.errors.descriptionTooLong);
    if (thumbnail && thumbnail.size > THUMBNAIL_MAX_BYTES) return setError(t.thumbnailHint);
    const problem = audienceProblem(audience);
    if (problem) return setError(problem);
    let scheduledStartAt: string | null = null;
    if (later) {
      const time = at ? new Date(at) : null;
      if (!time || Number.isNaN(time.getTime()) || time.getTime() <= Date.now()) return setError(c.needTime);
      scheduledStartAt = time.toISOString();
    }
    setError(null);
    start(async () => {
      const result = await createLiveAction({
        title: title.trim(),
        courseIds: [],
        ...audiencePayload(audience),
        scheduledStartAt,
        deleteAfterHours: deleteAfter,
        description,
        privacy: test ? 'unlisted' : privacy,
        categoryId,
        tags: [...new Set(tags.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean))],
        language,
        madeForKids,
        playlistId,
        test,
      });
      if (!result.ok) return setError(result.message);
      let created = result.data;
      // The broadcast exists now; the thumbnail goes on it. A refusal here
      // (an unverified channel) is said, and the broadcast stays.
      if (thumbnail) {
        const uploaded = await uploadThumbnail(created.id, thumbnail);
        if (uploaded.ok && uploaded.session) created = uploaded.session;
        if (!uploaded.ok) setError(c.thumbnailFailed(uploaded.message));
      }
      onCreated(created);
      setTitle('');
      setAudience(NEW_AUDIENCE);
      setLater(false);
      setAt('');
      setThumbnail(null);
      setTest(false);
      setMadeForKids(false);
    });
  };

  const chip = (on: boolean, name: string, label: string, pick: () => void, disabled = false) => (
    <label key={`${name}:${label}`} className={on ? 'live-chip live-chip--on' : disabled ? 'live-chip live-chip--disabled' : 'live-chip'}>
      <input type="radio" name={name} checked={on} disabled={disabled} onChange={pick} />
      {label}
    </label>
  );

  return (
    <section className={test ? 'live-card live-card--test' : 'live-card'} aria-labelledby="live-create">
      <h2 id="live-create" className="live-card__title">
        <Video className="size-5" aria-hidden="true" />
        {c.title}
      </h2>

      <label className={test ? 'live-test live-test--on' : 'live-test'}>
        <input type="checkbox" checked={test} onChange={(event) => setTest(event.target.checked)} />
        <FlaskConical className="size-5" aria-hidden="true" />
        <span>
          <strong>{c.test}</strong>
          <small>{c.testHint}</small>
        </span>
      </label>

      <label className="live-field">
        <span className="live-field__label">{c.name}</span>
        <input
          className="live-input"
          value={title}
          maxLength={100}
          placeholder={c.namePlaceholder}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      {/* A div, not a label: a label's control is its FIRST labelable child,
          which would be the reset button — a click on the caption would wipe the text. */}
      <div className="live-field">
        <span className="live-field__label live-field__label--row">
          <span id="live-create-description">{c.description}</span>
          <button type="button" className="live-link" onClick={() => setDescription(defaultDescription)}>
            {c.descriptionReset}
          </button>
        </span>
        <textarea
          className="live-input live-input--area"
          aria-labelledby="live-create-description"
          dir="auto"
          rows={7}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <small className="live-muted live-small">
          {c.descriptionHint}{' '}
          <span className="live-ltr">{utf8Bytes(description)} / {LIVE_DESCRIPTION_MAX_BYTES}</span>
        </small>
      </div>

      <AudiencePicker name="live-create" courses={courses} value={audience} onChange={setAudience} />

      <fieldset className="live-field">
        <legend className="live-field__label">{c.when}</legend>
        <div className="live-row">
          {chip(!later, 'live-when', c.now, () => setLater(false))}
          {chip(later, 'live-when', c.later, () => setLater(true))}
          {later ? (
            <input
              className="live-input live-input--time"
              type="datetime-local"
              aria-label={c.at}
              value={at}
              onChange={(event) => setAt(event.target.value)}
            />
          ) : null}
        </div>
      </fieldset>

      <fieldset className="live-field">
        <legend className="live-field__label">{c.privacy}</legend>
        <div className="live-row">
          {chip(test || privacy === 'unlisted', 'live-privacy', c.privacies.unlisted!, () => setPrivacy('unlisted'))}
          {chip(!test && privacy === 'public', 'live-privacy', c.privacies.public!, () => setPrivacy('public'), test)}
        </div>
        {!test && privacy === 'public' ? <p className="live-note live-note--warn">{t.privacyWarning}</p> : null}
      </fieldset>

      <div className="live-field">
        <span className="live-field__label">{c.thumbnail}</span>
        <div className="live-row">
          <label className="live-btn live-btn--soft live-upload">
            <ImageUp className="size-4" aria-hidden="true" />
            {thumbnail ? c.thumbnailChange : c.thumbnailPick}
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={(event) => {
                setThumbnail(event.target.files?.[0] ?? null);
                event.target.value = '';
              }}
            />
          </label>
          {thumbnail ? <span className="live-ltr live-small">{thumbnail.name}</span> : null}
        </div>
        <small className="live-muted live-small">{t.thumbnailHint}</small>
      </div>

      <fieldset className="live-field">
        <legend className="live-field__label">{c.madeForKids}</legend>
        <div className="live-row">
          {chip(!madeForKids, 'live-kids', c.no, () => setMadeForKids(false))}
          {chip(madeForKids, 'live-kids', c.yes, () => setMadeForKids(true))}
        </div>
        <small className="live-muted live-small">{c.madeForKidsHint}</small>
      </fieldset>

      <details className="live-panel">
        <summary className="live-panel__summary">
          <Settings2 className="size-4" aria-hidden="true" />
          {c.more}
        </summary>
        <div className="live-settings">
          <div className="live-settings__grid">
            <label className="live-field">
              <span className="live-field__label">{t.category}</span>
              <select className="live-input" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                {LIVE_CATEGORIES.map((id) => (
                  <option key={id} value={id}>{t.categories[id] ?? id}</option>
                ))}
              </select>
            </label>
            <label className="live-field">
              <span className="live-field__label">{t.language}</span>
              <select className="live-input" value={language} onChange={(event) => setLanguage(event.target.value as LiveLanguage)}>
                {LIVE_LANGUAGES.map((value) => (
                  <option key={value} value={value}>{a.languages[value] ?? value}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="live-field">
            <span className="live-field__label">{t.tags}</span>
            <input className="live-input" dir="auto" value={tags} onChange={(event) => setTags(event.target.value)} />
            <small className="live-muted live-small">{t.tagsHint}</small>
          </label>
          <PlaylistPicker value={playlistId} onChange={setPlaylistId} />
        </div>
      </details>

      <fieldset className="live-field">
        <legend className="live-field__label">{c.deleteAfter}</legend>
        <div className="live-row">
          {LIVE_DELETE_AFTER_HOURS.map((hours) =>
            chip(deleteAfter === hours, 'live-delete', hours === 24 ? c.hours24 : c.hours(hours), () => setDeleteAfter(hours)),
          )}
          {chip(deleteAfter === null, 'live-delete', c.keep, () => setDeleteAfter(null))}
        </div>
      </fieldset>

      {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}

      <button type="button" className="live-btn live-btn--primary live-btn--lg" disabled={pending} onClick={submit}>
        {test ? <FlaskConical className="size-5" aria-hidden="true" /> : <Radio className="size-5" aria-hidden="true" />}
        {pending ? c.working : test ? c.testSubmit : c.submit}
      </button>
    </section>
  );
}

/** The card's «مين يتفرّج» line. */
function audienceLine(session: LiveSessionAdmin): string {
  const s = a.session;
  const titles = session.courses.map((course) => course.title).filter(Boolean).join('، ');
  if (session.settings.audience === 'everyone') return s.audienceEveryone;
  if (session.settings.audience === 'month') {
    return session.audienceMonth ? s.audienceMonth(session.audienceMonth.title, titles) : s.audienceMonthGone;
  }
  return s.audience(titles);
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
  courses,
  mirrorEnabled,
  canPublish,
  onChange,
  onRemoved,
}: {
  session: LiveSessionAdmin;
  courses: LiveAdminState['courses'];
  mirrorEnabled: boolean;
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
    <article className={session.settings.test ? 'live-card live-session live-session--test' : 'live-card live-session'} data-status={session.status}>
      <div className="live-session__head">
        <span className="live-pill" data-status={session.status}>
          {session.status === 'live' ? <span className="live-pill__dot" aria-hidden="true" /> : null}
          {s.status[session.status]}
        </span>
        {session.settings.test ? (
          <span className="live-pill live-pill--test">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            {s.testBadge}
          </span>
        ) : null}
        <h3 className="live-session__title">{session.title}</h3>
        {isActive ? (
          <button type="button" className="live-icon-btn" onClick={refresh} disabled={pending} aria-label={s.refresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {session.settings.test && session.status !== 'deleted' ? (
        <p className="live-note live-note--test">
          {s.testNote}{' '}
          <a className="live-link" href={`/live/${session.id}`} target="_blank" rel="noreferrer">
            <ExternalLink className="size-3.5" aria-hidden="true" />
            {s.openWatch}
          </a>
        </p>
      ) : null}

      <ul className="live-facts">
        <li>{audienceLine(session)}</li>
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
          <SettingsPanel key={`${session.id}:${session.status}`} session={session} courses={courses} onChange={onChange} />
        </details>
      ) : null}

      {canPublish && session.status === 'live' ? <AdBreak session={session} /> : null}

      {canPublish && session.status === 'ended' ? (
        <SaveLesson session={session} courses={courses} mirrorEnabled={mirrorEnabled} onChange={onChange} />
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

/** «فاصل إعلاني» — on air only; YouTube runs it within seconds, if the channel may run ads at all. */
function AdBreak({ session }: { session: LiveSessionAdmin }) {
  const s = a.session;
  const [seconds, setSeconds] = useState<number>(LIVE_AD_BREAK_SECONDS[0]);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();

  const send = () => {
    if (!window.confirm(s.adBreakConfirm(seconds))) return;
    start(async () => {
      setMessage(null);
      const result = await adBreakAction(session.id, seconds);
      setMessage(result.ok ? { kind: 'ok', text: s.adBreakDone } : { kind: 'err', text: result.message });
    });
  };

  return (
    <div className="live-strip live-strip--ads">
      <Megaphone className="size-5" aria-hidden="true" />
      <select className="live-input live-input--short" value={seconds} onChange={(event) => setSeconds(Number(event.target.value))} aria-label={s.adBreak}>
        {LIVE_AD_BREAK_SECONDS.map((value) => (
          <option key={value} value={value}>{s.adBreakSeconds(value)}</option>
        ))}
      </select>
      <button type="button" className="live-btn live-btn--soft" disabled={pending} onClick={send}>
        {s.adBreak}
      </button>
      {message ? (
        <span className={message.kind === 'ok' ? 'live-note live-note--ok' : 'live-note live-note--err'} role="status">
          {message.text}
        </span>
      ) : null}
    </div>
  );
}

/**
 * «حفظ التسجيل كدرس» — a video lecture at the end of a unit, on the same
 * YouTube id (and its R2 copy). Once saved, the card links to the course.
 */
function SaveLesson({
  session,
  courses,
  mirrorEnabled,
  onChange,
}: {
  session: LiveSessionAdmin;
  courses: LiveAdminState['courses'];
  mirrorEnabled: boolean;
  onChange: (session: LiveSessionAdmin) => void;
}) {
  const l = a.session.lesson;
  const firstCourse = session.courses[0]?.id ?? courses[0]?.id ?? '';
  const [courseId, setCourseId] = useState(firstCourse);
  const [sectionId, setSectionId] = useState('');
  const [title, setTitle] = useState(session.title);
  const [publish, setPublish] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const sections = courses.find((course) => course.id === courseId)?.sections ?? [];

  if (session.settings.lessonId) {
    return (
      <div className="live-strip live-strip--lesson">
        <BookPlus className="size-5" aria-hidden="true" />
        <span>{l.done}</span>
        {session.settings.lessonCourseId ? (
          <a className="live-btn live-btn--soft" href={`/admin/courses/${session.settings.lessonCourseId}`}>
            <ExternalLink className="size-4" aria-hidden="true" />
            {l.open}
          </a>
        ) : null}
      </div>
    );
  }

  const save = () => {
    if (!sectionId) return setError(l.needSection);
    if (title.trim().length < 2) return setError(l.needName);
    setError(null);
    start(async () => {
      const result = await saveLessonAction(session.id, { sectionId, title: title.trim(), publish });
      if (!result.ok) return setError(result.message);
      onChange(result.data);
    });
  };

  return (
    <details className="live-panel live-panel--lesson">
      <summary className="live-panel__summary">
        <BookPlus className="size-4" aria-hidden="true" />
        {l.title}
      </summary>
      <div className="live-settings">
        <p className="live-muted live-small">{l.hint}</p>
        {!mirrorEnabled ? <p className="live-note live-note--warn">{l.noMirror}</p> : null}
        <div className="live-settings__grid">
          <label className="live-field">
            <span className="live-field__label">{l.course}</span>
            <select
              className="live-input"
              value={courseId}
              onChange={(event) => {
                setCourseId(event.target.value);
                setSectionId('');
              }}
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </label>
          <label className="live-field">
            <span className="live-field__label">{l.section}</span>
            <select className="live-input" value={sectionId} onChange={(event) => setSectionId(event.target.value)} disabled={sections.length === 0}>
              <option value="">{sections.length === 0 ? l.noSections : '—'}</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>{section.title}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="live-field">
          <span className="live-field__label">{l.name}</span>
          <input className="live-input" value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="live-switch">
          <input type="checkbox" checked={publish} onChange={(event) => setPublish(event.target.checked)} />
          <span>{l.publish}</span>
        </label>
        {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}
        <button type="button" className="live-btn live-btn--primary" disabled={pending} onClick={save}>
          <BookPlus className="size-4" aria-hidden="true" />
          {pending ? l.working : l.submit}
        </button>
      </div>
    </details>
  );
}
