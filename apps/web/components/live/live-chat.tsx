'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Pin, Send } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import { LIVE_CHAT_MAX, LiveChatMessageSchema, type LiveChatMessage } from '@ayman/contracts/live';
import { ApiRequestError, apiPost } from '@/lib/api';
import { liveChatErrorText } from '@/lib/live/errors';
import { upsertMessage, useLiveChat } from './use-live-chat';
import './live-chat.css';

const c = liveCopy.chat;

function authorOf(message: LiveChatMessage): string {
  if (message.source === 'teacher') return c.teacher;
  return message.authorName || c.anonymous;
}

/** One line of the chat — shared by the student and the teacher panels. */
export function ChatLine({ message, children }: { message: LiveChatMessage; children?: React.ReactNode }) {
  return (
    <li className="live-chat__line" data-source={message.source} data-mine={message.mine || undefined} data-pinned={message.pinned || undefined}>
      <span className="live-chat__author">
        {authorOf(message)}
        {message.source === 'youtube' ? <span className="live-chat__tag">{c.fromOutside}</span> : null}
      </span>
      <span className="live-chat__body" dir="auto">{message.body}</span>
      {children}
    </li>
  );
}

/** Keeps the list pinned to the newest line unless the reader scrolled up to read. */
export function useStickToBottom(dependency: unknown) {
  const ref = useRef<HTMLOListElement>(null);
  const stuck = useRef(true);
  useEffect(() => {
    const list = ref.current;
    if (list && stuck.current) list.scrollTop = list.scrollHeight;
  }, [dependency]);
  const onScroll = () => {
    const list = ref.current;
    if (list) stuck.current = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  };
  return { ref, onScroll };
}

/**
 * «الشات» under a broadcast, for a student. Names are short (first name and
 * an initial) and no account id ever reaches this page; the teacher's lines
 * are marked, YouTube's say «من برّه المنصة», one pinned line sits on top.
 */
export function LiveChat({ liveId, open }: { liveId: string; open: boolean }) {
  const [state, setState] = useLiveChat(
    `/api/live/${encodeURIComponent(liveId)}/chat/stream`,
    LiveChatMessageSchema,
    open,
    { messages: [], enabled: true, muted: false },
  );
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { ref, onScroll } = useStickToBottom(state.messages.length);
  const pinned = state.messages.find((message) => message.pinned) ?? null;

  if (!open) return null;

  const blocked = !state.enabled ? c.off : state.muted ? c.muted : null;

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body || pending || blocked) return;
    start(async () => {
      try {
        const message = await apiPost(`/api/live/${encodeURIComponent(liveId)}/chat`, LiveChatMessageSchema, { body });
        setText('');
        setNotice(null);
        setState((s) => ({ ...s, messages: upsertMessage(s.messages, message) }));
      } catch (error) {
        const status = error instanceof ApiRequestError ? error.status : null;
        const payload = error instanceof ApiRequestError ? error.payload : undefined;
        const code = payload && typeof payload === 'object' ? (payload as { code?: unknown }).code : undefined;
        if (code === 'live_chat_muted') setState((s) => ({ ...s, muted: true }));
        if (code === 'live_chat_off') setState((s) => ({ ...s, enabled: false }));
        setNotice(liveChatErrorText(status, payload));
      }
    });
  };

  return (
    <section className="live-chat" aria-labelledby="live-chat-title">
      <header className="live-chat__head">
        <h2 id="live-chat-title" className="live-chat__title">{c.title}</h2>
        {state.connection === 'lost' ? <span className="live-chat__status" role="status">{c.reconnecting}</span> : null}
      </header>

      {pinned ? (
        <div className="live-chat__pinned">
          <Pin className="size-4" aria-hidden="true" />
          <span className="live-chat__pinned-label">{c.pinned}</span>
          <span className="live-chat__body" dir="auto">{pinned.body}</span>
        </div>
      ) : null}

      <ol className="live-chat__list" ref={ref} onScroll={onScroll} aria-live="polite">
        {state.messages.length === 0 ? <li className="live-chat__empty">{c.empty}</li> : null}
        {state.messages.map((message) => (
          <ChatLine key={message.id} message={message} />
        ))}
      </ol>

      {blocked ? (
        <p className="live-chat__notice">{blocked}</p>
      ) : (
        <form className="live-chat__form" onSubmit={send}>
          <input
            className="live-chat__input"
            dir="auto"
            value={text}
            maxLength={LIVE_CHAT_MAX}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="live-chat__send" disabled={pending || !text.trim()} aria-label={c.send}>
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
      )}
      {notice && !blocked ? <p className="live-chat__notice" role="alert">{notice}</p> : null}
    </section>
  );
}
