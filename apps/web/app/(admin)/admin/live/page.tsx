import { notFound } from 'next/navigation';
import { liveCopy } from '@ayman/contracts/copy/live';
import { LiveAdminStateSchema } from '@ayman/contracts/live';
import { adminGet } from '@/lib/admin-api';
import { getEntitlements } from '@/lib/entitlements';
import { can, getSession } from '@/lib/session';
import { LiveStudio, type CallbackOutcome } from './studio';
import './live.css';

export const metadata = { title: liveCopy.admin.title };

const OUTCOMES: readonly CallbackOutcome[] = ['connected', 'denied', 'expired', 'noChannel', 'noRefresh', 'failed'];

/**
 * `/admin/live` — «البث المباشر».
 *
 * Read on the server so the screen opens with the channel, the courses and
 * every broadcast already there. `?yt=` is where the channel-connect callback
 * lands on a stack that has «البث المباشر» but not the full «يوتيوب» studio.
 */
export default async function LivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Not «forbidden»: on a stack without the entitlement this section is not here.
  if (!(await getEntitlements()).live) notFound();
  const session = await getSession();
  if (!can(session, 'social:read')) notFound();

  const params = await searchParams;
  const state = await adminGet('/api/admin/live', LiveAdminStateSchema);
  const callback = OUTCOMES.find((outcome) => outcome === params.yt) ?? null;

  return <LiveStudio state={state} callback={callback} canPublish={can(session, 'social:publish')} />;
}
