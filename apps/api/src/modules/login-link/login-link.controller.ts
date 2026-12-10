import { Body, Controller, Get, HttpCode, Param, Post, Query, UsePipes } from '@nestjs/common';
import { ZodValidationPipe } from 'nestjs-zod';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { LoggedOutQueryDto, LoginLinkBulkDto } from './login-link.dto';
import { LoginLinkService } from './login-link.service';

/**
 * «رابط دخول» — admin routes. Both sends require `student:set-password`, the
 * permission that already means «may give a way into a student's account»:
 * a link is weaker than a password reset (the token goes to the student's
 * own WhatsApp, never to the operator), but a staff member who may only
 * correct a year should not be able to message thousands of students either.
 * The list itself is `student:read` — it shows names and numbers, nothing more.
 */
@Controller('admin')
@UsePipes(ZodValidationPipe)
export class LoginLinkController {
  constructor(private readonly links: LoginLinkService) {}

  @RequirePermission('student:set-password')
  @Post('students/:userId/login-link')
  @HttpCode(200)
  send(@CurrentUser() user: AuthenticatedUser, @Param('userId') userId: string) {
    return this.links.sendOne(userId, user.id);
  }

  @RequirePermission('student:read')
  @Get('login-links/logged-out')
  loggedOut(@Query() query: LoggedOutQueryDto) {
    return this.links.loggedOut(query.withinDays);
  }

  @RequirePermission('student:set-password')
  @Post('login-links/bulk')
  @HttpCode(200)
  bulk(@CurrentUser() user: AuthenticatedUser, @Body() body: LoginLinkBulkDto) {
    return this.links.startBulk(body.withinDays, user.id);
  }
}
