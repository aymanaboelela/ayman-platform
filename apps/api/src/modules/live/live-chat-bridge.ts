import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { isFeatureEnabled } from '../../common/entitlements';
import { LiveChatService } from './live-chat.service';

/**
 * The YouTube-chat poller's clock. Every 5 s it asks `LiveChatService` which
 * broadcasts are due — each one is polled no faster than its own
 * `chatNextPollAt` (≥ 20 s apart), so this tick is only the resolution, not
 * the rate. Does nothing on a stack without `live`, and nothing while no
 * broadcast is live with «شات يوتيوب» on and someone watching.
 */
@Injectable()
export class LiveChatBridge {
  private readonly logger = new Logger(LiveChatBridge.name);
  private running = false;

  constructor(private readonly chat: LiveChatService) {}

  @Interval(5_000)
  async tick(): Promise<void> {
    if (!isFeatureEnabled('live') || this.running) return;
    this.running = true;
    try {
      await this.chat.pollDue();
    } catch (error) {
      this.logger.warn(`live chat bridge tick: ${error instanceof Error ? error.message : 'unknown'}`);
    } finally {
      this.running = false;
    }
  }
}
