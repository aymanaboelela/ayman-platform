'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

/**
 * «رجوع» to wherever the visitor actually came from — the home page, a card on
 * `/courses`, the course page — instead of always to one fixed page.
 *
 * The subscribe page's back link used to be a plain link to the course page,
 * so somebody who tapped «الاشتراك في الكورس» on a home-page card and then
 * changed their mind landed on a page they had never opened. `router.back()`
 * returns them to it, scroll position and all.
 *
 * `href` stays the fallback, and stays a real `href`: a tab opened straight on
 * this URL has no history entry to go back to, and a middle-click or a crawler
 * needs somewhere to go.
 */
export function BackLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (window.history.length <= 1) return;
    event.preventDefault();
    router.back();
  }
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
