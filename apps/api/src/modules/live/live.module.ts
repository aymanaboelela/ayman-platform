import { Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import type Redis from 'ioredis';
import { AuditModule } from '../../audit/audit.module';
import { REDIS, RedisModule } from '../../redis/redis.module';
import { FileSignatureService } from '../media/file-signature.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { VideoMirrorModule } from '../video-mirror/video-mirror.module';
import { YoutubeStudioModule } from '../youtube-studio/youtube-studio.module';
import { LiveChatBridge } from './live-chat-bridge';
import { LiveAdminChatController, LiveChatController } from './live-chat.controller';
import { LiveChatRealtime } from './live-chat-realtime';
import { LiveChatService } from './live-chat.service';
import { LiveAdminController, LiveController } from './live.controller';
import { LiveService } from './live.service';
import { ContentModule } from '../content/content.module';
import { LiveSweeper } from './live-sweeper.service';

/**
 * «البث المباشر». The channel and its grant come from `YoutubeStudioModule`
 * (exported for this), the R2 copy's origin and bucket from
 * `VideoMirrorModule`. The sweeper and the chat bridge are timers, inert
 * without `ScheduleModule`. The chat's Redis subscriber is closed on shutdown.
 */
@Module({
  // ContentModule: «حفظ التسجيل كدرس» creates the lecture through `LessonService`.
  imports: [AuditModule, RedisModule, NotificationsModule, VideoMirrorModule, YoutubeStudioModule, ContentModule],
  // The chat controllers are listed BEFORE the broadcast ones: `admin/live/:id/chat`
  // must not be read as `admin/live/:id` with a tail.
  controllers: [LiveChatController, LiveAdminChatController, LiveAdminController, LiveController],
  providers: [
    LiveService,
    LiveSweeper,
    LiveChatService,
    LiveChatBridge,
    FileSignatureService,
    { provide: LiveChatRealtime, inject: [REDIS], useFactory: (redis: Redis) => new LiveChatRealtime(redis) },
  ],
})
export class LiveModule implements OnModuleDestroy {
  constructor(@Inject(LiveChatRealtime) private readonly realtime: LiveChatRealtime) {}

  async onModuleDestroy(): Promise<void> {
    await this.realtime.close();
  }
}
