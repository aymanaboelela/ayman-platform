import {
  BadRequestException,
  Body,
  ForbiddenException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle, seconds } from '@nestjs/throttler';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  type LiveChatAdminHistory,
  type LiveChatAdminMessage,
  type LiveChatFrame,
  type LiveChatHistory,
  type LiveChatMessage,
  type LiveSessionAdmin,
} from '@ayman/contracts/live';
import { MAX_YOUTUBE_THUMBNAIL_BYTES } from '@ayman/contracts/youtube/studio';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator';
import { RequireFeature } from '../../auth/decorators/require-feature.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { userHasPermission } from '../../auth/permissions';
import { LiveChatRealtime, WATCHING_TTL_S } from './live-chat-realtime';
import { LiveChatService, frameForStudent } from './live-chat.service';
import { LiveAdBreakDto, LiveChatMuteDto, LiveChatPostDto, LiveSaveLessonDto, LiveSettingsDto, LiveTeacherChatPostDto } from './live.dto';
import { LiveService, type LiveUploadFile } from './live.service';

const PING_MS = 20_000;
/** A stream reconnects by itself after this; keeps a forgotten tab from holding a socket for days. */
const MAX_STREAM_MS = 3 * 3_600_000;
const MAX_STREAMS_PER_USER = 3;
const openStreams = new Map<string, number>();

const UPLOAD = FileInterceptor('file', {
  storage: memoryStorage(),
  limits: { fileSize: MAX_YOUTUBE_THUMBNAIL_BYTES, files: 1, fields: 0 },
});

/**
 * One SSE stream: headers that stop every proxy on the way from buffering
 * (the arena's and the notifications' own), a ping that also tells the
 * YouTube bridge someone is watching, and cleanup on the RESPONSE's close.
 */
function openStream(
  key: string,
  response: Response,
  realtime: LiveChatRealtime,
  liveId: string,
  /** `null` = this stream does not get that frame (another student's mute). */
  map: (frame: LiveChatFrame<LiveChatAdminMessage>) => LiveChatFrame<LiveChatMessage | LiveChatAdminMessage> | null,
  first: () => Promise<LiveChatFrame<LiveChatMessage | LiveChatAdminMessage>>,
  logger: Logger,
): void {
  const open = openStreams.get(key) ?? 0;
  if (open >= MAX_STREAMS_PER_USER) {
    response.status(429).json({ message: 'too many open live chat streams' });
    return;
  }
  openStreams.set(key, open + 1);
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'private, no-store, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  response.flushHeaders();
  response.write('retry: 3000\n\n');

  let closed = false;
  const send = (frame: LiveChatFrame<LiveChatMessage | LiveChatAdminMessage>): void => {
    if (!closed) response.write(`data: ${JSON.stringify(frame)}\n\n`);
  };
  // Subscribe before the first frame, so nothing between the two is lost.
  const unsubscribe = realtime.subscribe(liveId, (raw) => {
    const frame = map(raw as LiveChatFrame<LiveChatAdminMessage>);
    if (frame) send(frame);
  });
  const heartbeat = setInterval(() => {
    send({ type: 'ping', at: Date.now() });
    void realtime.markWatching(liveId);
  }, Math.min(PING_MS, (WATCHING_TTL_S - 5) * 1000));
  const cleanup = (): void => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    clearTimeout(lifetime);
    unsubscribe();
    const left = (openStreams.get(key) ?? 1) - 1;
    if (left > 0) openStreams.set(key, left);
    else openStreams.delete(key);
    response.end();
  };
  const lifetime = setTimeout(cleanup, MAX_STREAM_MS);
  response.on('close', cleanup);

  first()
    .then(send)
    .catch((error: Error) => {
      logger.warn(`live chat stream ${liveId}: ${error.message}`);
      cleanup();
    });
}

/** «شات البث» for students — `/api/live/:id/chat*`. Who may read or write is `LiveService.assertCanWatch`. */
@Controller('live/:id/chat')
@RequireFeature('live')
export class LiveChatController {
  private readonly logger = new Logger(LiveChatController.name);

  constructor(
    private readonly chat: LiveChatService,
    private readonly realtime: LiveChatRealtime,
  ) {}

  @Get()
  history(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string): Promise<LiveChatHistory> {
    return this.chat.historyFor(user, id);
  }

  @Throttle({ short: { limit: 3, ttl: seconds(1) }, medium: { limit: 30, ttl: seconds(60) } })
  @Get('stream')
  async stream(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Res() response: Response): Promise<void> {
    // Refused BEFORE the stream opens — a 403 a page can read, not a dead socket.
    // The check runs once; `hello` reuses the row and loads the messages once.
    const row = await this.chat.rowFor(user, id);
    openStream(`s:${user.id}`, response, this.realtime, id, (frame) => frameForStudent(frame, user.id), () => this.chat.hello(user, row), this.logger);
  }

  /** Per-student cooldown in the service too; this is the route-level ceiling. */
  @Throttle({ short: { limit: 2, ttl: seconds(1) }, medium: { limit: 20, ttl: seconds(60) } })
  @Post()
  @UsePipes(ZodValidationPipe)
  post(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: LiveChatPostDto): Promise<LiveChatMessage> {
    return this.chat.postAsStudent(user, id, body.body);
  }
}

/** The teacher's side of the chat, the settings panel and the thumbnail — `/api/admin/live/:id/*`. */
@Controller('admin/live/:id')
@RequireFeature('live')
export class LiveAdminChatController {
  private readonly logger = new Logger(LiveAdminChatController.name);

  constructor(
    private readonly chat: LiveChatService,
    private readonly live: LiveService,
    private readonly realtime: LiveChatRealtime,
  ) {}

  @RequirePermission('social:publish')
  @Post('settings')
  @UsePipes(ZodValidationPipe)
  settings(@Param('id', ParseUUIDPipe) id: string, @Body() body: LiveSettingsDto): Promise<LiveSessionAdmin> {
    return this.live.updateSettings(id, body);
  }

  @RequirePermission('social:publish')
  @Post('thumbnail')
  @UseInterceptors(UPLOAD)
  thumbnail(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: LiveUploadFile): Promise<LiveSessionAdmin> {
    if (!file) throw new BadRequestException('no file uploaded');
    return this.live.setThumbnail(id, file);
  }

  /** «فاصل إعلاني» — one per press; YouTube itself spaces them. */
  @RequirePermission('social:publish')
  @Throttle({ short: { limit: 1, ttl: seconds(10) }, medium: { limit: 6, ttl: seconds(600) } })
  @Post('ad-break')
  @HttpCode(204)
  @UsePipes(ZodValidationPipe)
  async adBreak(@Param('id', ParseUUIDPipe) id: string, @Body() body: LiveAdBreakDto): Promise<void> {
    await this.live.adBreak(id, body);
  }

  /**
   * «حفظ التسجيل كدرس». The guard reads ONE permission per route, so the
   * second — `lesson:write`, since it creates a lecture in a course — is
   * checked here, the way the guard checks: per ACCOUNT (`userHasPermission`
   * — an assistant is role `owner` with a per-account «اقفل», and an agent
   * key is narrower than its creator), never per role.
   */
  @RequirePermission('social:publish')
  @Post('lesson')
  @UsePipes(ZodValidationPipe)
  saveLesson(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: LiveSaveLessonDto): Promise<LiveSessionAdmin> {
    if (!userHasPermission(user.id, user.role, 'lesson:write')) throw new ForbiddenException('lesson:write required');
    return this.live.saveAsLesson(id, body);
  }

  @RequirePermission('social:read')
  @Get('chat')
  history(@Param('id', ParseUUIDPipe) id: string): Promise<LiveChatAdminHistory> {
    return this.chat.adminHistory(id);
  }

  @RequirePermission('social:read')
  @Throttle({ short: { limit: 3, ttl: seconds(1) }, medium: { limit: 30, ttl: seconds(60) } })
  @Get('chat/stream')
  async stream(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Res() response: Response): Promise<void> {
    const row = await this.chat.rowFor(null, id);
    openStream(`a:${user.id}`, response, this.realtime, id, (frame) => frame, () => this.chat.hello(null, row), this.logger);
  }

  @RequirePermission('social:publish')
  @Post('chat')
  @UsePipes(ZodValidationPipe)
  post(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: LiveTeacherChatPostDto): Promise<LiveChatAdminMessage> {
    return this.chat.postAsTeacher(id, user.id, body.body, body.toYoutube);
  }

  @RequirePermission('social:publish')
  @Post('chat/:messageId/pin')
  @HttpCode(204)
  async pin(@Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string): Promise<void> {
    await this.chat.pin(id, messageId, true);
  }

  @RequirePermission('social:publish')
  @Delete('chat/:messageId/pin')
  @HttpCode(204)
  async unpin(@Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string): Promise<void> {
    await this.chat.pin(id, messageId, false);
  }

  @RequirePermission('social:publish')
  @Post('chat/:messageId/mute')
  @HttpCode(204)
  async mute(@Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string): Promise<void> {
    await this.chat.muteAuthor(id, messageId);
  }

  @RequirePermission('social:publish')
  @Post('chat/unmute')
  @HttpCode(204)
  @UsePipes(ZodValidationPipe)
  async unmute(@Param('id', ParseUUIDPipe) id: string, @Body() body: LiveChatMuteDto): Promise<void> {
    await this.chat.unmute(id, body.userId);
  }

  /** Every student muted on this broadcast, in one statement — never N racing calls. */
  @RequirePermission('social:publish')
  @Post('chat/unmute-all')
  unmuteAll(@Param('id', ParseUUIDPipe) id: string): Promise<{ unmuted: number }> {
    return this.chat.unmuteAll(id);
  }

  @RequirePermission('social:publish')
  @Delete('chat/:messageId')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string): Promise<void> {
    await this.chat.remove(id, messageId);
  }

  @RequirePermission('social:publish')
  @Delete('chat')
  clear(@Param('id', ParseUUIDPipe) id: string): Promise<{ deleted: number }> {
    return this.chat.clear(id);
  }

  @RequirePermission('social:read')
  @Get('chat/export')
  async export(@Param('id', ParseUUIDPipe) id: string, @Res() response: Response): Promise<void> {
    const csv = await this.chat.exportCsv(id);
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', `attachment; filename="live-chat-${id}.csv"`);
    response.send(csv);
  }
}
