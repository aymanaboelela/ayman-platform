import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module';
import { RedisModule } from '../../redis/redis.module';
import { EntitlementModule } from '../entitlement/entitlement.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { VideoMirrorModule } from '../video-mirror/video-mirror.module';
import { YoutubeStudioModule } from '../youtube-studio/youtube-studio.module';
import { LiveAdminController, LiveController } from './live.controller';
import { LiveService } from './live.service';
import { LiveSweeper } from './live-sweeper.service';

/**
 * «البث المباشر». The channel and its grant come from `YoutubeStudioModule`
 * (exported for this), the R2 copy's origin and bucket from
 * `VideoMirrorModule`. The sweeper is a cron, inert without `ScheduleModule`.
 */
@Module({
  imports: [AuditModule, RedisModule, NotificationsModule, EntitlementModule, VideoMirrorModule, YoutubeStudioModule],
  controllers: [LiveAdminController, LiveController],
  providers: [LiveService, LiveSweeper],
})
export class LiveModule {}
