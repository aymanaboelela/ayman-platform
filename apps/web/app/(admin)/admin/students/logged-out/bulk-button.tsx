'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { formatCopy } from '@ayman/contracts/format';
import { copy } from '@ayman/contracts/copy/admin';
import { Button } from '@ayman/ui/components/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@ayman/ui/components/dialog';
import { startLoginLinkBulkAction } from '../login-link-actions';

const c = loginLinkCopy.admin.list;

/**
 * «ابعت رابط دخول للكل» — queues the whole list as one paced campaign
 * (`LoginLinkService.startBulk`). A confirm dialog first: it messages
 * hundreds of students, and the sentence says how it is paced and that
 * nobody gets two links in a day.
 */
export function BulkLoginLinkButton({ withinDays, count }: { withinDays: number; count: number }) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ text: string; campaignId: string | null; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  const start = () =>
    startTransition(async () => {
      const outcome = await startLoginLinkBulkAction(withinDays);
      if (outcome === null) setResult({ text: c.bulkFailed, campaignId: null, ok: false });
      else if (outcome.queued === 0) setResult({ text: c.bulkNone, campaignId: null, ok: false });
      else setResult({ text: formatCopy(c.bulkStarted, { count: outcome.queued }), campaignId: outcome.campaignId, ok: true });
      setOpen(false);
    });

  return (
    <div className="flex flex-wrap items-center gap-3">
      {result ? (
        <span role="status" className={`text-[length:var(--fs-text-sm)] ${result.ok ? 'text-ok' : 'text-err'}`}>
          {result.text}
          {result.campaignId ? (
            <>
              {' '}
              <Link href={`/admin/marketing/campaigns/${result.campaignId}`} className="text-accent-text underline">
                {c.openCampaign}
              </Link>
            </>
          ) : null}
        </span>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" disabled={count === 0 || pending}>
            {formatCopy(c.bulkSend, { count: count.toLocaleString('en') })}
          </Button>
        </DialogTrigger>
        <DialogContent closeLabel={copy.admin.common.close}>
          <DialogHeader>
            <DialogTitle>{c.title}</DialogTitle>
            <DialogDescription>{formatCopy(c.bulkConfirm, { count: count.toLocaleString('en') })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {copy.admin.actions.cancel}
              </Button>
            </DialogClose>
            <Button type="button" onClick={start} disabled={pending}>
              {pending ? loginLinkCopy.admin.sending : c.bulkStart}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
