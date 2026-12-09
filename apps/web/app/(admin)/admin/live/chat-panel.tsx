'use client';

import { useEffect, useState, useTransition } from 'react';
import { z } from 'zod';
import { Download, MicOff, Mic, Pin, PinOff, Send, Trash2 } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import {
  LIVE_CHAT_MAX,
  LiveChatAdminHistorySchema,
  LiveChatAdminMessageSchema,
  type LiveChatAdminMessage,
  type LiveSessionAdmin,
} from '@ayman/contracts/live';
import { ApiRequestError, apiGet, apiPost, resolve } from '@/lib/api';
import { CSRF_HEADER, readCsrfToken } from '@/lib/csrf';
import { liveErrorText } from '@/lib/live/errors';
import { ChatLine, useStickToBottom } from '@/components/live/live-chat';
import { upsertMessage, useLiveChat } from '@/components/live/use-live-chat';

/**
 * A moderation call that answers 204: the refusal's JSON body is kept on the
 * error (`apiPostVoid`/`apiDelete` drop it), so «مكتوم بالفعل» and «الحصة
 * خلصت» reach the screen as their own sentences.
 */
async function moderate(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<void> {
  const response = await fetch(resolve(path), {
    method,
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json', [CSRF_HEADER]: readCsrfToken() },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new ApiRequestError(response.status, path, await response.json().catch(() => undefined));
}

const a = liveCopy.admin;
const t = a.chat;
const OPEN = new Set<LiveSessionAdmin['status']>(['scheduled', 'waiting', 'live']);

/**
 * The teacher's chat for one broadcast: live over SSE while it is open, the
 * stored transcript after. Reply (optionally to YouTube too), pin one line,
 * delete, mute a student for this broadcast — a YouTube viewer's mute is a
 * temporary YouTube ban that costs 200 units, so it asks first.
 */
export function ChatPanel({ session, canPublish }: { session: LiveSessionAdmin; canPublish: boolean }) {
  const base = `/api/admin/live/${encodeURIComponent(session.id)}`;
  const open = OPEN.has(session.status);
  const [state, setState] = useLiveChat(`${base}/chat/stream`, LiveChatAdminMessageSchema, open, { messages: [], enabled: true, muted: false });
  const [quota, setQuota] = useState<{ spentToday: number; dailyCap: number } | null>(null);
  const [mutedIds, setMutedIds] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [toYoutube, setToYoutube] = useState(session.settings.teacherToYoutube);
  // The setting is the default; when it is changed in «الإعدادات», follow it
  // (adjusted during render, React's pattern for state derived from a prop).
  const [followed, setFollowed] = useState(session.settings.teacherToYoutube);
  if (followed !== session.settings.teacherToYoutube) {
    setFollowed(session.settings.teacherToYoutube);
    setToYoutube(session.settings.teacherToYoutube);
  }
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { ref, onScroll } = useStickToBottom(state.messages.length);

  // The quota line and the muted list come from the read; the stream carries messages.
  useEffect(() => {
    let cancelled = false;
    apiGet(`${base}/chat`, LiveChatAdminHistorySchema)
      .then((history) => {
        if (cancelled) return;
        setQuota(history.quota);
        setMutedIds(history.mutedUserIds);
        if (!open) setState((s) => ({ ...s, messages: history.messages, enabled: history.enabled }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [base, open, setState]);

  const fail = (caught: unknown) => {
    const status = caught instanceof ApiRequestError ? caught.status : null;
    setError(liveErrorText(status, caught instanceof ApiRequestError ? caught.payload : undefined));
  };

  const act = (work: () => Promise<void>) =>
    start(async () => {
      setError(null);
      try {
        await work();
      } catch (caught) {
        fail(caught);
      }
    });

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    act(async () => {
      const message = await apiPost(`${base}/chat`, LiveChatAdminMessageSchema, { body, toYoutube });
      setText('');
      setState((s) => ({ ...s, messages: upsertMessage(s.messages, message) }));
    });
  };

  const pin = (message: LiveChatAdminMessage) =>
    act(async () => {
      if (message.pinned) await moderate('DELETE', `${base}/chat/${message.id}/pin`);
      else await moderate('POST', `${base}/chat/${message.id}/pin`);
      // An ended broadcast has no stream to echo it: one pinned line, here too.
      setState((s) => ({
        ...s,
        messages: s.messages.map((m) => (m.id === message.id ? { ...m, pinned: !message.pinned } : message.pinned ? m : { ...m, pinned: false })),
      }));
    });

  const remove = (message: LiveChatAdminMessage) =>
    act(async () => {
      await moderate('DELETE', `${base}/chat/${message.id}`);
      setState((s) => ({ ...s, messages: s.messages.filter((m) => m.id !== message.id) }));
    });

  const mute = (message: LiveChatAdminMessage) => {
    if (message.source === 'youtube' && !window.confirm(t.muteYoutubeConfirm)) return;
    act(async () => {
      await moderate('POST', `${base}/chat/${message.id}/mute`);
      if (message.userId) setMutedIds((ids) => [...new Set([...ids, message.userId!])]);
      // A YouTube viewer has no account id: every line of theirs is marked by
      // the server on the next read; this one is marked now.
      setState((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          (message.userId !== null && m.userId === message.userId) || m.id === message.id ? { ...m, muted: true } : m,
        ),
      }));
    });
  };

  const unmute = (userId: string) =>
    act(async () => {
      await moderate('POST', `${base}/chat/unmute`, { userId });
      setMutedIds((ids) => ids.filter((id) => id !== userId));
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.userId === userId ? { ...m, muted: false } : m)) }));
    });

  const unmuteAll = () =>
    act(async () => {
      await apiPost(`${base}/chat/unmute-all`, z.object({ unmuted: z.number() }), {});
      setMutedIds([]);
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.userId !== null ? { ...m, muted: false } : m)) }));
    });

  const clear = () => {
    if (!window.confirm(t.clearConfirm)) return;
    act(async () => {
      await moderate('DELETE', `${base}/chat`);
      setState((s) => ({ ...s, messages: [] }));
    });
  };

  return (
    <div className="live-chat live-chat--admin">
      <header className="live-chat__head">
        <h4 className="live-chat__title">{t.title}</h4>
        {!state.enabled ? <span className="live-pill">{t.off}</span> : null}
        {quota ? <span className="live-muted live-small">{t.quota(quota.spentToday, quota.dailyCap)}</span> : null}
        <span className="live-chat__tools">
          <a className="live-icon-btn" href={`${base}/chat/export`} download aria-label={t.export} title={t.export}>
            <Download className="size-4" aria-hidden="true" />
          </a>
          {canPublish ? (
            <button type="button" className="live-icon-btn" onClick={clear} disabled={pending} aria-label={t.clear} title={t.clear}>
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </span>
      </header>

      <ol className="live-chat__list" ref={ref} onScroll={onScroll} aria-live="polite">
        {state.messages.length === 0 ? <li className="live-chat__empty">{t.empty}</li> : null}
        {state.messages.map((message) => (
          <ChatLine key={message.id} message={message}>
            <span className="live-chat__meta">
              {message.source === 'youtube' ? <span className="live-chat__tag">{t.fromYoutube}</span> : null}
              {message.sentToYoutube ? <span className="live-chat__tag">{t.sentToYoutube}</span> : null}
              {message.muted ? (
                <span className="live-chat__tag live-chat__tag--warn" title={message.source === 'youtube' ? t.youtubeMuteNote : undefined}>
                  {t.muted}
                </span>
              ) : null}
            </span>
            {canPublish ? (
              <span className="live-chat__actions">
                <button type="button" className="live-icon-btn" disabled={pending} onClick={() => pin(message)} aria-label={message.pinned ? t.unpin : t.pin} title={message.pinned ? t.unpin : t.pin}>
                  {message.pinned ? <PinOff className="size-4" aria-hidden="true" /> : <Pin className="size-4" aria-hidden="true" />}
                </button>
                {message.source !== 'teacher' ? (
                  message.muted && message.userId ? (
                    <button type="button" className="live-icon-btn" disabled={pending} onClick={() => unmute(message.userId!)} aria-label={t.unmute} title={t.unmute}>
                      <Mic className="size-4" aria-hidden="true" />
                    </button>
                  ) : !message.muted ? (
                    <button type="button" className="live-icon-btn" disabled={pending} onClick={() => mute(message)} aria-label={t.mute} title={t.mute}>
                      <MicOff className="size-4" aria-hidden="true" />
                    </button>
                  ) : null
                ) : null}
                <button type="button" className="live-icon-btn" disabled={pending} onClick={() => remove(message)} aria-label={t.remove} title={t.remove}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </span>
            ) : null}
          </ChatLine>
        ))}
      </ol>

      {mutedIds.length > 0 && canPublish ? (
        <p className="live-muted live-small">
          {t.muted}: {mutedIds.length}{' '}
          <button type="button" className="live-link" disabled={pending} onClick={unmuteAll}>
            {t.unmuteAll}
          </button>
        </p>
      ) : null}

      {canPublish && open ? (
        <form className="live-chat__form" onSubmit={send}>
          <input
            className="live-chat__input"
            dir="auto"
            value={text}
            maxLength={LIVE_CHAT_MAX}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            onChange={(event) => setText(event.target.value)}
          />
          <label className="live-switch live-switch--compact">
            <input type="checkbox" checked={toYoutube} onChange={(event) => setToYoutube(event.target.checked)} />
            <span>{t.toYoutube}</span>
          </label>
          <button type="submit" className="live-chat__send" disabled={pending || !text.trim()} aria-label={t.send}>
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
      ) : null}
      {error ? <p className="live-note live-note--err" role="alert">{error}</p> : null}
    </div>
  );
}
