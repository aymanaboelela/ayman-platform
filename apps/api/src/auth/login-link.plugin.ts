import { randomBytes } from 'node:crypto';
import type { BetterAuthPlugin } from 'better-auth';
import { createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';
import { LOGIN_LINK_REFUSED_QUERY, type LoginLinkRefusal } from '@ayman/contracts/admin/login-link';
import type { AuditService } from '../audit/audit.service';
import type { PrismaClient } from '../generated/prisma/client';
import { readDeviceId } from '../modules/sessions/device-identity';
import { copy } from '@ayman/contracts/copy';
import { tenantName } from '../common/tenant';
import { asLoginLinkStore, consumeLoginLink } from './login-link';
import { isPreviewAgent, LOGIN_LINK_GATE_HEADERS, renderLoginLinkGate } from './login-link-gate';

export interface LoginLinkPluginOptions {
  prisma: PrismaClient;
  appUrl: string;
  audit: Pick<AuditService, 'record'>;
  /** `SessionDeviceService.recordLogin` — «أجهزتي» must list this session. */
  recordDevice: (input: {
    sessionId: string;
    userId: string;
    ipAddress: string | null;
    userAgent: string | null;
    deviceId: string | null;
  }) => Promise<void>;
}

/**
 * «رابط دخول» — `GET /api/auth/login-link?token=…`. Opens a one-time link
 * (`login-link.ts`) and lands the student on `/dashboard`, signed in.
 *
 * A user agent that looks like a link-preview fetcher (`login-link-gate.ts`)
 * gets a one-button page instead, whose form `POST`s the token back here; only
 * that POST (or a plain browser GET) burns it. A preview never submits a form,
 * and a phone misread as a bot is one tap from the same sign-in.
 *
 * ## Why a plugin and not a Nest route
 *
 * The cookie. `setSessionCookie` writes exactly the cookie every other
 * sign-in writes — `__Host-session_token`, signed with `BETTER_AUTH_SECRET`,
 * the attributes in `auth.config.ts`, and the full session Max-Age (400
 * days) — so there is no second copy of that recipe to drift.
 * `dontRememberMe` is forced `false`: a stale «don't remember me» cookie in
 * the browser would otherwise turn this into a session cookie that dies with
 * the tab, which is the very failure this endpoint exists to repair.
 *
 * ## Why the session is written here and not through `createSession`
 *
 * Same reason as `owner-sign-in.plugin.ts`: `databaseHooks.session.create`
 * runs the device limit, and a student who lost their cookie still has their
 * old session rows counting against it — the limit would refuse the very
 * recovery it was never meant to block. The ban check that hook also does is
 * in `consumeLoginLink`. Unlike the owner's session, this one IS recorded in
 * `session_devices`: it is the student's own device, and «أجهزتي» must show it.
 *
 * Every refusal lands on `/login?link=<reason>`, which explains it and points
 * at «نسيت كلمة السر؟» — and is logged and audited, so a link that «didn't
 * work» can be answered from the audit log.
 */
export function loginLink(options: LoginLinkPluginOptions) {
  const { prisma, appUrl, audit, recordDevice } = options;
  const store = asLoginLinkStore(prisma);

  return {
    id: 'login-link',
    endpoints: {
      loginLink: createAuthEndpoint(
        '/login-link',
        {
          method: ['GET', 'POST'],
          // GET carries the token in the link; the gate's form POSTs it in the body.
          query: z.object({ token: z.string().max(256).optional() }).optional(),
          body: z.object({ token: z.string().max(256).optional() }).optional(),
          // Better Auth accepts JSON only by default; a script-free HTML form
          // can only send form-urlencoded.
          metadata: { allowedMediaTypes: ['application/x-www-form-urlencoded', 'application/json'] },
        },
        async (ctx) => {
          const headers = ctx.request?.headers;
          const userAgent = headers?.get('user-agent')?.slice(0, 512) || null;
          const ipAddress = headers?.get('cf-connecting-ip')?.trim() || null;
          const isPost = ctx.request?.method === 'POST';
          const token = (isPost ? ctx.body?.token : ctx.query?.token) ?? '';

          if (!isPost && isPreviewAgent(userAgent)) {
            return new Response(renderLoginLinkGate(token, tenantName(copy.site.platformName)), {
              status: 200,
              headers: LOGIN_LINK_GATE_HEADERS,
            });
          }

          const refuse = async (reason: LoginLinkRefusal, userId: string | null): Promise<never> => {
            console.warn('login-link: refused', reason, userId ?? '-');
            try {
              await audit.record({
                action: 'student:login-link-refused',
                resourceType: 'user',
                resourceId: userId ?? 'unknown',
                outcome: 'denied',
                actorUserId: null,
                actorIp: ipAddress,
                actorUserAgent: userAgent,
                requestId: null,
                metadata: { reason },
              });
            } catch (error) {
              console.error('login-link: audit row failed', error);
            }
            const target = new URL('/login', appUrl);
            target.searchParams.set(LOGIN_LINK_REFUSED_QUERY, reason);
            throw ctx.redirect(target.toString());
          };

          const consumed = await consumeLoginLink(store, token);
          if (!consumed.ok) return refuse(consumed.reason, 'userId' in consumed ? consumed.userId : null);

          const user = await ctx.context.internalAdapter.findUserById(consumed.userId);
          if (!user) return refuse('invalid', consumed.userId);

          const now = Date.now();
          const session = await prisma.session.create({
            data: {
              id: randomBytes(24).toString('base64url'),
              token: randomBytes(24).toString('base64url'),
              userId: user.id,
              expiresAt: new Date(now + ctx.context.sessionConfig.expiresIn * 1000),
              ipAddress,
              userAgent,
            },
          });

          try {
            await recordDevice({
              sessionId: session.id,
              userId: user.id,
              ipAddress,
              userAgent,
              deviceId: readDeviceId(headers?.get('cookie')),
            });
          } catch (error) {
            console.error('login-link: failed to record the device', error);
          }

          try {
            await audit.record({
              action: 'student:login-link-use',
              resourceType: 'user',
              resourceId: user.id,
              outcome: 'success',
              actorUserId: user.id,
              actorIp: ipAddress,
              actorUserAgent: userAgent,
              requestId: null,
              metadata: { sessionId: session.id },
            });
          } catch (error) {
            // A row that fails to land must not turn into a door that will not open.
            console.error('login-link: audit row failed', error);
          }

          await setSessionCookie(ctx, { session, user }, false);
          throw ctx.redirect(new URL('/dashboard', appUrl).toString());
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
