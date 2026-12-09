'use client';

import { useEffect, useState } from 'react';
import { z, type ZodType } from 'zod';
import type { LiveChatMessage } from '@ayman/contracts/live';

/** Not one frame (the server pings every 20 s) for this long = the line is dead; open it again. */
const SILENCE_MS = 50_000;
/** The newest this many stay on screen — a two-hour class must not grow the DOM forever. */
const KEEP = 300;

export type ChatConnection = 'connecting' | 'open' | 'lost';

export interface LiveChatState<M extends LiveChatMessage> {
  messages: M[];
  enabled: boolean;
  muted: boolean;
  connection: ChatConnection;
}

function frameSchema<M extends LiveChatMessage>(message: ZodType<M>) {
  return z.discriminatedUnion('type', [
    z.object({ type: z.literal('hello'), enabled: z.boolean(), muted: z.boolean(), messages: z.array(message) }),
    z.object({ type: z.literal('message'), message }),
    z.object({ type: z.literal('delete'), id: z.string() }),
    z.object({ type: z.literal('pin'), id: z.string(), pinned: z.boolean() }),
    z.object({ type: z.literal('clear') }),
    z.object({ type: z.literal('enabled'), enabled: z.boolean() }),
    z.object({ type: z.literal('muted'), muted: z.boolean(), userId: z.string().optional() }),
    z.object({ type: z.literal('ping'), at: z.number() }),
  ]);
}

/** Adds or replaces one message — the sender sees its own POST answer AND the stream's copy. */
export function upsertMessage<M extends LiveChatMessage>(list: M[], next: M): M[] {
  const index = list.findIndex((message) => message.id === next.id);
  if (index >= 0) return list.map((message, at) => (at === index ? { ...message, ...next, mine: message.mine || next.mine } : message));
  return [...list, next].slice(-KEEP);
}

/**
 * The chat under a broadcast, over SSE: `hello` carries the whole state, so a
 * reconnect repairs the screen by itself. EventSource retries on its own; on
 * top of it, a silence watchdog for the phone whose socket died quietly.
 *
 * `open` is false once the broadcast is over — no connection is held for a
 * recording nobody can comment on.
 */
export function useLiveChat<M extends LiveChatMessage>(
  url: string,
  message: ZodType<M>,
  open: boolean,
  initial: { messages: M[]; enabled: boolean; muted: boolean },
) {
  const [state, setState] = useState<LiveChatState<M>>({ ...initial, connection: open ? 'connecting' : 'lost' });

  useEffect(() => {
    if (!open) return;
    const schema = frameSchema(message);
    let source: EventSource | null = null;
    let lastFrameAt = Date.now();
    let failures = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      source?.close();
      const current = new EventSource(url);
      source = current;
      lastFrameAt = Date.now();
      current.onopen = () => {
        failures = 0;
        setState((s) => ({ ...s, connection: 'open' }));
      };
      current.onmessage = (event: MessageEvent<string>) => {
        lastFrameAt = Date.now();
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          return;
        }
        const frame = schema.safeParse(parsed);
        if (!frame.success) return;
        const f = frame.data;
        setState((s) => {
          switch (f.type) {
            case 'hello':
              return { ...s, enabled: f.enabled, muted: f.muted, messages: (f.messages as M[]).slice(-KEEP), connection: 'open' };
            case 'message':
              return { ...s, messages: upsertMessage(s.messages, f.message as M) };
            case 'delete':
              return { ...s, messages: s.messages.filter((m) => m.id !== f.id) };
            case 'pin':
              return { ...s, messages: s.messages.map((m) => (m.id === f.id ? { ...m, pinned: f.pinned } : m)) };
            case 'clear':
              return { ...s, messages: [] };
            case 'enabled':
              return { ...s, enabled: f.enabled };
            case 'muted':
              // The teacher's stream names the account; a student's carries only its own flag.
              return f.userId === undefined
                ? { ...s, muted: f.muted }
                : { ...s, messages: s.messages.map((m) => ('userId' in m && m.userId === f.userId ? { ...m, muted: f.muted } : m)) };
            default:
              return s;
          }
        });
      };
      current.onerror = () => {
        setState((s) => ({ ...s, connection: 'lost' }));
        if (current.readyState === EventSource.CLOSED) {
          current.close();
          failures += 1;
          retry = setTimeout(connect, Math.min(15_000, 1_000 * 2 ** (failures - 1)));
        }
      };
    };

    connect();
    const watchdog = setInterval(() => {
      if (Date.now() - lastFrameAt > SILENCE_MS) {
        setState((s) => ({ ...s, connection: 'lost' }));
        connect();
      }
    }, 5_000);
    return () => {
      stopped = true;
      clearInterval(watchdog);
      if (retry) clearTimeout(retry);
      source?.close();
    };
  }, [url, message, open]);

  return [state, setState] as const;
}
