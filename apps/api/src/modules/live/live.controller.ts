import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UsePipes } from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';
import type { LiveAdminState, LiveNow, LivePlaylists, LiveSessionAdmin, LiveWatch } from '@ayman/contracts/live';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator';
import { RequireFeature } from '../../auth/decorators/require-feature.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { userHasPermission } from '../../auth/permissions';
import { LiveCreateDto, LiveTransitionDto } from './live.dto';
import { LiveService } from './live.service';

/**
 * Creating a broadcast spends ~54 YouTube quota units (insert, insert, bind
 * at 1 each, and 51 to file it under «Education»). A teacher trying again is
 * a few a minute; more is a stuck finger.
 */
const CREATE_THROTTLE = {
  short: { limit: 1, ttl: seconds(5) },
  medium: { limit: 5, ttl: seconds(60) },
  long: { limit: 40, ttl: seconds(3600) },
};

/**
 * «البث المباشر» — `/api/admin/live/*`, behind the `live` entitlement and the
 * social studio's permission family, for the reason `YoutubeStudioController`
 * gives: anything that changes the PUBLIC channel is `social:publish`.
 */
@Controller('admin/live')
@RequireFeature('live')
@UsePipes(ZodValidationPipe)
export class LiveAdminController {
  constructor(private readonly live: LiveService) {}

  @RequirePermission('social:read')
  @Get()
  state(@CurrentUser() user: AuthenticatedUser): Promise<LiveAdminState> {
    // Per account, like the guard: a role check would hand the stream key to
    // an assistant whose «النشر» is locked, or to a read-only agent key.
    return this.live.state(userHasPermission(user.id, user.role, 'social:publish'));
  }

  @RequirePermission('social:publish')
  @Throttle(CREATE_THROTTLE)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: LiveCreateDto): Promise<LiveSessionAdmin> {
    return this.live.create(body, user.id);
  }

  /** Declared before `:id`, which would otherwise take «playlists» for an id. */
  @RequirePermission('social:publish')
  @Throttle({ short: { limit: 2, ttl: seconds(1) }, medium: { limit: 20, ttl: seconds(60) } })
  @Get('playlists')
  playlists(@Query('fresh') fresh?: string): Promise<LivePlaylists> {
    return this.live.playlists(fresh === '1');
  }

  @RequirePermission('social:read')
  @Get(':id')
  one(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string): Promise<LiveSessionAdmin> {
    return this.live.one(id, userHasPermission(user.id, user.role, 'social:publish'));
  }

  @RequirePermission('social:publish')
  @Post(':id/transition')
  transition(@Param('id', ParseUUIDPipe) id: string, @Body() body: LiveTransitionDto): Promise<LiveSessionAdmin> {
    return this.live.transition(id, body.to);
  }

  @RequirePermission('social:publish')
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.live.remove(id);
  }
}

/**
 * The students' half — `/api/live/*`. Any signed-in account may ask; what it
 * gets back is decided per broadcast by the subscription check in
 * `LiveService` (a live grant on one of its courses), never by the URL.
 */
@Controller('live')
@RequireFeature('live')
export class LiveController {
  constructor(private readonly live: LiveService) {}

  @Get('now')
  now(@CurrentUser() user: AuthenticatedUser): Promise<LiveNow> {
    return this.live.nowFor(user.id);
  }

  @Get(':id')
  watch(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string): Promise<LiveWatch> {
    return this.live.watch(user, id);
  }
}
