import { Logger } from '@nestjs/common';
import type Redis from 'ioredis';

/**
 * «شات البث» fan-out — one Redis channel per broadcast, so a message written
 * on any API process reaches every open stream. Same shape as
 * `arena-realtime.ts`: one duplicated subscriber connection, local listener
 * sets, unsubscribe when the last listener on a channel leaves.
 *
 * Frames are published ONCE in the admin shape; each stream maps them to what
 * its viewer may see (a student never receives account ids).
 */
type Listener = (raw: unknown) => void;

const channelFor = (liveId: string) => `live:chat:${liveId}`;
const watchingKey = (liveId: string) => `live:watching:${liveId}`;

/** A stream heartbeat keeps this alive; the YouTube bridge polls only while it is. */
export const WATCHING_TTL_S = 45;

export class LiveChatRealtime {
  private readonly logger = new Logger('LiveChatRealtime');
  private subscriber: Redis | null = null;
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(private readonly redis: Redis) {}

  async publish(liveId: string, frame: unknown): Promise<void> {
    await this.redis.publish(channelFor(liveId), JSON.stringify(frame)).catch(() => undefined);
  }

  /** Someone has this broadcast's chat open right now. */
  async markWatching(liveId: string): Promise<void> {
    await this.redis.set(watchingKey(liveId), '1', 'EX', WATCHING_TTL_S).catch(() => undefined);
  }

  async isWatched(liveId: string): Promise<boolean> {
    try {
      return (await this.redis.exists(watchingKey(liveId))) === 1;
    } catch {
      return false;
    }
  }

  subscribe(liveId: string, listener: Listener): () => void {
    const channel = channelFor(liveId);
    const set = this.listeners.get(channel);
    if (set) set.add(listener);
    else {
      this.listeners.set(channel, new Set([listener]));
      void this.connection()
        .subscribe(channel)
        .catch((error: Error) => this.logger.warn(`subscribe ${channel}: ${error.message}`));
    }
    return () => {
      const current = this.listeners.get(channel);
      if (!current) return;
      current.delete(listener);
      if (current.size > 0) return;
      this.listeners.delete(channel);
      void this.connection()
        .unsubscribe(channel)
        .catch((error: Error) => this.logger.warn(`unsubscribe ${channel}: ${error.message}`));
    };
  }

  async close(): Promise<void> {
    this.listeners.clear();
    if (this.subscriber) {
      await this.subscriber.quit().catch(() => undefined);
      this.subscriber = null;
    }
  }

  private connection(): Redis {
    if (this.subscriber) return this.subscriber;
    const subscriber = this.redis.duplicate({
      connectionName: 'ayman-api-live-chat',
      enableOfflineQueue: true,
      maxRetriesPerRequest: null,
    });
    subscriber.on('message', (channel: string, raw: string) => this.deliver(channel, raw));
    subscriber.on('error', (error: Error) => this.logger.warn(`live chat subscriber: ${error.message}`));
    this.subscriber = subscriber;
    return subscriber;
  }

  private deliver(channel: string, raw: string): void {
    const set = this.listeners.get(channel);
    if (!set) return;
    let frame: unknown;
    try {
      frame = JSON.parse(raw);
    } catch {
      return;
    }
    for (const listener of set) {
      try {
        listener(frame);
      } catch (error) {
        this.logger.warn(`live chat listener: ${(error as Error).message}`);
      }
    }
  }
}
