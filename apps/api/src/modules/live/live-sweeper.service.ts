import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { isFeatureEnabled } from '../../common/entitlements';
import { LIVE_POLL_SWEEP_MS, LiveService } from './live.service';

/**
 * «البث المباشر» — the minute-by-minute half, same shape as
 * `LessonPublishSweeper`.
 *
 *   1. Every broadcast on air, waiting for its signal, or due within a quarter
 *      of an hour is checked against YouTube (batched, at most once a
 *      minute). That is what flips the status students read, notifies the
 *      audience the moment it goes live, and hands the recording to the R2
 *      mirror when it ends — none of it waits for the admin screen to be open.
 *   2. Every recording whose «امسح التسجيل بعد» has come is removed: the video
 *      off the channel (`videos.delete`) AND our copy out of the bucket.
 *
 * One row's failure never stops the rest; the next tick is a minute away. A
 * stack without the `live` entitlement does nothing at all.
 */
@Injectable()
export class LiveSweeper {
  private readonly logger = new Logger(LiveSweeper.name);
  private running = false;

  constructor(private readonly live: LiveService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async sweep(): Promise<{ polled: number; deleted: number }> {
    if (!isFeatureEnabled('live') || this.running) return { polled: 0, deleted: 0 };
    this.running = true;
    try {
      const now = new Date();
      let polled = 0;
      const due = await this.live.dueForPoll(now);
      if (due.length > 0) {
        try {
          polled = (await this.live.refreshDue(due, LIVE_POLL_SWEEP_MS)).size;
        } catch (error) {
          // Not connected, quota gone, Google down: the next minute asks again.
          this.logger.warn(`live poll skipped: ${error instanceof Error ? error.message : 'unknown'}`);
        }
      }

      let deleted = 0;
      for (const row of await this.live.dueForDelete(now)) {
        try {
          await this.live.removeArtifacts(row, 'schedule');
          deleted += 1;
        } catch (error) {
          this.logger.error(`scheduled live delete failed for ${row.id}`, error as Error);
        }
      }
      // «بعد ما يخلص خليه خاص» once the R2 copy is ready.
      await this.live.applyDeferredPrivacy().catch((error: unknown) =>
        this.logger.warn(`deferred privacy skipped: ${error instanceof Error ? error.message : 'unknown'}`),
      );
      return { polled, deleted };
    } finally {
      this.running = false;
    }
  }
}
