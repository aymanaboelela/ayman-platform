'use client';

import { useState, useTransition } from 'react';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { formatCopy } from '@ayman/contracts/format';
import { Button } from '@ayman/ui/components/button';
import { Card, CardBody, CardHeader, CardTitle } from '@ayman/ui/components/card';
import { sendLoginLinkAction } from '../login-link-actions';

const c = loginLinkCopy.admin;

/**
 * «ابعت رابط دخول» — a one-time sign-in link to this student's WhatsApp, for
 * the student the old 90-day cookie signed out who does not know their
 * password (most of them). The link never appears on this screen: the API
 * mints it and sends it, and answers only with what happened.
 *
 * Students only, for the same reason `SetPasswordSection` stands down on a
 * staff row — the API refuses any other role, and a button that can only
 * fail reads as broken.
 */
export function LoginLinkSection({ userId, role }: { userId: string; role: string }) {
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  if (role !== 'student') return null;

  const send = () =>
    startTransition(async () => {
      const result = await sendLoginLinkAction(userId);
      const text =
        result.status === 'recent'
          ? formatCopy(c.results.recent, {
              at: result.lastSentAt ? new Date(result.lastSentAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }) : '',
            })
          : c.results[result.status];
      setMessage({ text, ok: result.status === 'sent' });
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{c.sectionTitle}</CardTitle>
      </CardHeader>
      <CardBody className="space-y-4">
        <p className="text-[length:var(--fs-text-sm)] leading-relaxed text-fg-muted">{c.sectionLead}</p>
        <Button type="button" onClick={send} disabled={pending}>
          {pending ? c.sending : c.send}
        </Button>
        {message ? (
          <p
            role="status"
            aria-live="polite"
            className={`text-[length:var(--fs-text-sm)] ${message.ok ? 'text-ok' : 'text-err'}`}
          >
            {message.text}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
