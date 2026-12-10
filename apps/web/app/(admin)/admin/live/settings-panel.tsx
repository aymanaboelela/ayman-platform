'use client';

import { useState, useTransition } from 'react';
import { ImageUp, Save } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import {
  LIVE_CATEGORIES,
  LIVE_DELETE_AFTER_HOURS,
  LIVE_LATENCIES,
  LIVE_DESCRIPTION_MAX_BYTES,
  LIVE_PRIVACIES,
  LiveSessionAdminSchema,
  utf8Bytes,
  type LiveAdminState,
  type LiveDeleteAfterHours,
  type LiveLatency,
  type LivePrivacy,
  type LiveSessionAdmin,
  type LiveSettingsInput,
} from '@ayman/contracts/live';
import { post } from '@/lib/upload-client';
import { liveErrorText } from '@/lib/live/errors';
import { updateLiveSettingsAction } from './actions';
import { AudiencePicker, audienceOfSession, audiencePayload, audienceProblem, sameAudience } from './audience-picker';

const a = liveCopy.admin;
const t = a.settings;

/** YouTube's thumbnail ceiling, checked here so a 5 MB photo is refused before it is sent. */
const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

/** `<input type="datetime-local">` speaks the browser's local wall clock, without a zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function parseTags(raw: string): string[] {
  return [...new Set(raw.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean))];
}

function sameList(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

/**
 * «إعدادات البث» for one broadcast. Sends only what changed — the API turns
 * it into ONE `liveBroadcasts.update` (+ one `videos.update` when the
 * category, tags, title or description moved), so a save is cheap. Latency
 * and auto-start lock once the broadcast is on air: YouTube refuses them.
 */
export function SettingsPanel({
  session,
  courses,
  onChange,
}: {
  session: LiveSessionAdmin;
  courses: LiveAdminState['courses'];
  onChange: (next: LiveSessionAdmin) => void;
}) {
  const initial = session.settings;
  const preLive = session.status === 'scheduled' || session.status === 'waiting';
  const ended = session.status === 'ended' || session.status === 'deleted';

  const [title, setTitle] = useState(session.title);
  const [description, setDescription] = useState(initial.description);
  const [at, setAt] = useState(toLocalInput(session.scheduledStartAt));
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [tags, setTags] = useState(initial.tags.join('، '));
  const [privacy, setPrivacy] = useState<LivePrivacy>(initial.privacy);
  const [enableDvr, setEnableDvr] = useState(initial.enableDvr);
  const [latency, setLatency] = useState<LiveLatency>(initial.latency);
  const [autoStart, setAutoStart] = useState(initial.autoStart);
  const [autoStop, setAutoStop] = useState(initial.autoStop);
  const [deleteAfter, setDeleteAfter] = useState<LiveDeleteAfterHours | null>(session.deleteAfterHours as LiveDeleteAfterHours | null);
  const [privacyAfterEnd, setPrivacyAfterEnd] = useState<LivePrivacy | null>(initial.privacyAfterEnd);
  const [chatEnabled, setChatEnabled] = useState(initial.chatEnabled);
  const [youtubeChatIn, setYoutubeChatIn] = useState(initial.youtubeChatIn);
  const [teacherToYoutube, setTeacherToYoutube] = useState(initial.teacherToYoutube);
  const [studentsToYoutube, setStudentsToYoutube] = useState(initial.studentsToYoutube);
  const [audience, setAudience] = useState(() => audienceOfSession(session));

  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);

  const changes = (): LiveSettingsInput | string => {
    const patch: LiveSettingsInput = {};
    if (title.trim() !== session.title) {
      if (title.trim().length < 3) return a.create.needTitle;
      if (/[<>]/.test(title)) return a.errors.angleBrackets;
      patch.title = title.trim();
    }
    if (description !== initial.description) {
      if (/[<>]/.test(description)) return a.errors.angleBrackets;
      if (utf8Bytes(description) > LIVE_DESCRIPTION_MAX_BYTES) return a.errors.descriptionTooLong;
      patch.description = description;
    }
    if (session.status === 'scheduled' && at !== toLocalInput(session.scheduledStartAt)) {
      const time = at ? new Date(at) : null;
      if (!time || Number.isNaN(time.getTime()) || time.getTime() <= Date.now()) return a.create.needTime;
      patch.scheduledStartAt = time.toISOString();
    }
    if (categoryId !== initial.categoryId) patch.categoryId = categoryId;
    const nextTags = parseTags(tags);
    if (!sameList(nextTags, initial.tags)) patch.tags = nextTags;
    if (privacy !== initial.privacy) patch.privacy = privacy;
    if (enableDvr !== initial.enableDvr) patch.enableDvr = enableDvr;
    if (latency !== initial.latency) patch.latency = latency;
    if (autoStart !== initial.autoStart) patch.autoStart = autoStart;
    if (autoStop !== initial.autoStop) patch.autoStop = autoStop;
    if (deleteAfter !== session.deleteAfterHours) patch.deleteAfterHours = deleteAfter;
    if (privacyAfterEnd !== initial.privacyAfterEnd) patch.privacyAfterEnd = privacyAfterEnd;
    if (chatEnabled !== initial.chatEnabled) patch.chatEnabled = chatEnabled;
    if (youtubeChatIn !== initial.youtubeChatIn) patch.youtubeChatIn = youtubeChatIn;
    if (teacherToYoutube !== initial.teacherToYoutube) patch.teacherToYoutube = teacherToYoutube;
    if (studentsToYoutube !== initial.studentsToYoutube) patch.studentsToYoutube = studentsToYoutube;
    if (!sameAudience(audience, audienceOfSession(session))) {
      const problem = audienceProblem(audience);
      if (problem) return problem;
      Object.assign(patch, audiencePayload(audience));
    }
    return patch;
  };

  const save = () => {
    const patch = changes();
    if (typeof patch === 'string') return setMessage({ kind: 'err', text: patch });
    if (Object.keys(patch).length === 0) return setMessage({ kind: 'ok', text: t.saved });
    setMessage(null);
    start(async () => {
      const result = await updateLiveSettingsAction(session.id, patch);
      if (!result.ok) return setMessage({ kind: 'err', text: result.message });
      onChange(result.data);
      setMessage({ kind: 'ok', text: t.saved });
    });
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > THUMBNAIL_MAX_BYTES) return setMessage({ kind: 'err', text: t.thumbnailHint });
    setUploading(true);
    setMessage(null);
    const response = await post(`/api/admin/live/${encodeURIComponent(session.id)}/thumbnail`, file);
    setUploading(false);
    if (!response) return setMessage({ kind: 'err', text: a.errors.generic });
    let body: unknown;
    try {
      body = JSON.parse(response.body);
    } catch {
      body = undefined;
    }
    if (response.status < 200 || response.status >= 300) {
      return setMessage({ kind: 'err', text: liveErrorText(response.status, body) });
    }
    const parsed = LiveSessionAdminSchema.safeParse(body);
    if (parsed.success) onChange(parsed.data);
    setMessage({ kind: 'ok', text: t.thumbnailDone });
  };

  const toggle = (label: string, checked: boolean, set: (value: boolean) => void, disabled = false, hint?: string) => (
    <label className={disabled ? 'live-switch live-switch--off' : 'live-switch'}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => set(event.target.checked)} />
      <span>{label}</span>
      {hint ? <small className="live-muted live-small">{hint}</small> : null}
    </label>
  );

  return (
    <div className="live-settings">
      <label className="live-field">
        <span className="live-field__label">{t.name}</span>
        <input className="live-input" value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />
      </label>

      <label className="live-field">
        <span className="live-field__label">{t.description}</span>
        <textarea
          className="live-input live-input--area"
          dir="auto"
          value={description}
          rows={3}
          onChange={(event) => setDescription(event.target.value)}
        />
        <small className="live-muted live-small">
          {t.descriptionHint}{' '}
          <span className="live-ltr">{utf8Bytes(description)} / {LIVE_DESCRIPTION_MAX_BYTES}</span>
        </small>
      </label>

      <AudiencePicker name={`live-${session.id}`} courses={courses} value={audience} onChange={setAudience} />

      {session.status === 'scheduled' ? (
        <label className="live-field">
          <span className="live-field__label">{t.when}</span>
          <input className="live-input live-input--time" type="datetime-local" value={at} onChange={(event) => setAt(event.target.value)} />
        </label>
      ) : null}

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
          <span className="live-field__label">{t.tags}</span>
          <input className="live-input" dir="auto" value={tags} onChange={(event) => setTags(event.target.value)} />
          <small className="live-muted live-small">{t.tagsHint}</small>
        </label>
      </div>

      <fieldset className="live-field">
        <legend className="live-field__label">{t.privacy}</legend>
        <div className="live-row">
          {LIVE_PRIVACIES.map((value) => (
            <label key={value} className={privacy === value ? 'live-chip live-chip--on' : 'live-chip'}>
              <input type="radio" name={`privacy-${session.id}`} checked={privacy === value} onChange={() => setPrivacy(value)} />
              {t.privacies[value]}
            </label>
          ))}
        </div>
        {privacy === 'public' ? <p className="live-note live-note--warn">{t.privacyWarning}</p> : null}
        {privacy === 'private' ? <p className="live-note live-note--warn">{t.privateWarning}</p> : null}
        {ended && initial.privacyAfterEnd === 'private' && initial.privacy !== 'private' ? (
          <p className="live-muted live-small">{t.privateAfterEndWaits}</p>
        ) : null}
        {session.shareUrl ? (
          <p className="live-share">
            <span className="live-field__label">{t.shareLink}</span>
            <a className="live-ltr" href={session.shareUrl} target="_blank" rel="noreferrer">{session.shareUrl}</a>
          </p>
        ) : null}
      </fieldset>

      <fieldset className="live-field">
        <legend className="live-field__label">{t.latency}</legend>
        <div className="live-row">
          {LIVE_LATENCIES.map((value) => (
            <label key={value} className={latency === value ? 'live-chip live-chip--on' : 'live-chip'}>
              <input
                type="radio"
                name={`latency-${session.id}`}
                checked={latency === value}
                disabled={!preLive}
                onChange={() => setLatency(value)}
              />
              {t.latencies[value]}
            </label>
          ))}
        </div>
        {!preLive ? <small className="live-muted live-small">{t.lockedOnceLive}</small> : null}
      </fieldset>

      <div className="live-switches">
        {toggle(t.dvr, enableDvr, setEnableDvr, !preLive, !preLive ? t.lockedOnceLive : undefined)}
        {toggle(t.autoStart, autoStart, setAutoStart, !preLive, !preLive ? t.lockedOnceLive : undefined)}
        {toggle(t.autoStop, autoStop, setAutoStop, ended)}
      </div>

      <fieldset className="live-field">
        <legend className="live-field__label">{t.afterEnd}</legend>
        <div className="live-row">
          {LIVE_DELETE_AFTER_HOURS.map((hours) => (
            <label key={hours} className={deleteAfter === hours ? 'live-chip live-chip--on' : 'live-chip'}>
              <input type="radio" name={`delete-${session.id}`} checked={deleteAfter === hours} onChange={() => setDeleteAfter(hours)} />
              {hours === 24 ? a.create.hours24 : a.create.hours(hours)}
            </label>
          ))}
          <label className={deleteAfter === null ? 'live-chip live-chip--on' : 'live-chip'}>
            <input type="radio" name={`delete-${session.id}`} checked={deleteAfter === null} onChange={() => setDeleteAfter(null)} />
            {a.create.keep}
          </label>
        </div>
        {!ended ? (
          <label className="live-field live-field--inline">
            <span className="live-field__label">{t.privacyAfterEnd}</span>
            <select
              className="live-input"
              value={privacyAfterEnd ?? ''}
              onChange={(event) => setPrivacyAfterEnd(event.target.value ? (event.target.value as LivePrivacy) : null)}
            >
              <option value="">{t.privacyAfterEndKeep}</option>
              {LIVE_PRIVACIES.map((value) => (
                <option key={value} value={value}>{t.privacies[value]}</option>
              ))}
            </select>
          </label>
        ) : null}
        {!ended && privacyAfterEnd === 'private' ? <p className="live-note live-note--warn">{t.privateWarning}</p> : null}
      </fieldset>

      <fieldset className="live-field">
        <legend className="live-field__label">{t.chat}</legend>
        <div className="live-switches">
          {toggle(t.chatEnabled, chatEnabled, setChatEnabled)}
          {toggle(t.youtubeChatIn, youtubeChatIn, setYoutubeChatIn)}
          {toggle(t.teacherToYoutube, teacherToYoutube, setTeacherToYoutube)}
          {toggle(t.studentsToYoutube, studentsToYoutube, setStudentsToYoutube)}
        </div>
        <small className="live-muted live-small">{t.quotaNote}</small>
      </fieldset>

      <div className="live-field">
        <span className="live-field__label">{t.thumbnail}</span>
        <label className="live-btn live-btn--soft live-upload">
          <ImageUp className="size-4" aria-hidden="true" />
          {uploading ? t.thumbnailUploading : t.thumbnailUpload}
          <input
            type="file"
            accept="image/jpeg,image/png"
            disabled={uploading}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
        <small className="live-muted live-small">{t.thumbnailHint}</small>
      </div>

      <p className="live-muted live-small">{t.cannot}</p>

      {message ? (
        <p className={message.kind === 'ok' ? 'live-note live-note--ok' : 'live-note live-note--err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
          {message.text}
        </p>
      ) : null}

      <button type="button" className="live-btn live-btn--primary" disabled={pending} onClick={save}>
        <Save className="size-4" aria-hidden="true" />
        {pending ? t.saving : t.save}
      </button>
    </div>
  );
}
