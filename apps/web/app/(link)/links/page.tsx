import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BadgeCheck,
  BookMarked,
  BookOpen,
  ChevronLeft,
  GraduationCap,
  Newspaper,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { copy } from '@ayman/contracts';
import {
} from '@ayman/contracts/site-profiles';
import { waMeHref } from '@ayman/contracts/whatsapp';
import { getEntitlements } from '@/lib/entitlements';
import { TENANT_CONTACT_FALLBACK } from '@/lib/tenant-contact';
import { IS_AYMAN, tenantName } from '@/lib/tenant';
import { LinkhubPicker } from './linkhub-picker';
import { tenantSentence } from '@/lib/tenant-copy';
import { TEACHES_CODE } from '@/lib/tenant-subject';
import { bySubject } from '@/lib/subject-copy';
import { subjectCopy } from '@ayman/contracts/copy/subject';
import {
  SOCIAL_MARKS,
  SocialIcon,
  inkBrand,
  type SocialKey,
} from '@/components/site/social-icons';
import { JsonLd } from '@/components/seo/json-ld';
import { brandImage } from '@/lib/brand-image';
import { ThemedImage } from '@/components/themed-image';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { buildMetadata } from '@/lib/seo/metadata';
import { getBranding, getPublicSettingsOrDefaults } from '@/lib/settings';

const c = copy.linkhub;

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    /*
     * «كل اللينكات», NOT the bare name. `/about` exists to win a search for
     * «أيمن أبو العلا» and its whole docblock is about not competing with the
     * homepage for that query; a second page titled with the same three words
     * would put this site in a three-way race against itself. The `<h1>` below
     * IS the name, because a profile card that does not lead with whose it is
     * is not a profile card — but the SERP entry says what the page is for.
     */
    title: c.pageTitle,
    /*
     * ⚠️ `tenantSentence()`. `c.pageTitle` above is «كل اللينكات» and carries no
     * name, which is exactly what made this one survive every sweep: the title
     * is clean, so the page looked done. The DESCRIPTION opens «كل حسابات
     * ولينكات المهندس أيمن أبو العلا في مكان واحد» — and a description is the
     * grey line under the blue one in a search result, and the body text of the
     * preview card every one of these links generates when it is pasted into
     * WhatsApp. This URL exists to be pasted into bios, so it is the single
     * most-shared string on the deployment.
     */
    description: tenantSentence(c.description),
    path: '/links',
  });
}

/**
 * `/links` — the one URL that goes in a bio.
 *
 * ## Why this page exists at all when the footer already lists these
 *
 * YouTube, Instagram, TikTok and Facebook each allow the creator ONE link. The
 * homepage is the wrong thing to spend it on: someone arriving from a TikTok
 * comment is usually not there to enrol, they are there to check that the
 * account they just watched is the same person as the platform being
 * advertised — and to find the next platform. A landing page answers the first
 * question in three scrolls and the second one in the footer.
 *
 * So the trade this page makes, deliberately, is breadth over depth: every
 * destination the project has, one tap from the top of the viewport, with the
 * platform itself as the only thing styled as a call to action.
 *
 * ## Where the links come from, and why not from here
 *
 * Settings first, the contract constants as the backstop — the exact shape
 * `site-footer.tsx` established and for the reasons written there: the
 * settings row starts empty, so reading settings alone would ship a page with
 * no links on it, and reading the constants alone would make this the one
 * surface that ignores what an admin typed into `/admin/settings`.
 *
 * `getPublicSettingsOrDefaults()` and never `getPublicSettings()`: this page is
 * prerendered, the throwing variant fails `next build`, and `next build` runs
 * inside `docker build` where no API is listening.
 *
 * ## The rows that are missing on purpose
 *
 * `telegram`, `facebookGroup`, `whatsappGroup` and `email` have no fallback
 * constant, because this repository does not know them and a guessed contact
 * detail sends a student to somebody else. They render when an admin fills
 * them in and are absent until then — never as a link to a platform's own
 * homepage, which is the specific bug `site-profiles.ts` was created to end.
 */
export default async function LinksPage() {
  const [{ contact }, features, branding] = await Promise.all([
    getPublicSettingsOrDefaults(),
    getEntitlements(),
    getBranding(),
  ]);

  /*
   * The setting first, then THIS DEPLOYMENT's own fallback. There used to be a
   * shipped one
   * (`?? OFFICIAL_PROFILES.youtube` and friends), which meant a deployment
   * whose `site_settings.contact` was empty published Ayman's four accounts —
   * and, worse, `?? OFFICIAL_WHATSAPP_E164` put his personal number behind the
   * «كلّمنا» button. On his own domain that is invisible, because `seed.ts`
   * fills the settings in on first boot; on anybody else's it silently routes
   * their students to him.
   *
   * But dropping the fallback entirely was also wrong, and shipped: this page
   * is PRERENDERED, `next build` runs with no API, and
   * `getPublicSettingsOrDefaults()` answers `contact: {}` when it cannot reach
   * one — so the first request after every deploy served «تابعني» and «كلّمنا»
   * as headings above EMPTY lists. `TENANT_CONTACT_FALLBACK` is per-deployment
   * and gated on `TENANT_KEY`, so it is right in both directions.
   *
   * A row with no destination anywhere is still dropped, which is what
   * `telegram`, `facebookGroup`, `whatsappGroup` and `email` have always done.
   */
  const whatsappChannel = contact.whatsappChannel ?? TENANT_CONTACT_FALLBACK.whatsappChannel;
  /* `waMeHref` strips the leading `+` and changes nothing else — `wa.me`
     rejects the E.164 form. Nullable, and now genuinely so: it answers `null`
     both for a stored number that is not E.164 and for a deployment that has
     not been given a number at all, and either way the row is dropped rather
     than rendered as a link to WhatsApp's marketing page. */
  const whatsappChat = waMeHref(contact.whatsapp ?? TENANT_CONTACT_FALLBACK.whatsapp);

  const social: SocialRow[] = (
    [
      { key: 'youtube', href: contact.youtube ?? TENANT_CONTACT_FALLBACK.youtube, label: copy.landing.footerYoutube },
      { key: 'instagram', href: contact.instagram ?? TENANT_CONTACT_FALLBACK.instagram, label: copy.landing.footerInstagram },
      { key: 'tiktok', href: contact.tiktok ?? TENANT_CONTACT_FALLBACK.tiktok, label: copy.landing.footerTiktok },
      { key: 'facebook', href: contact.facebook ?? TENANT_CONTACT_FALLBACK.facebook, label: copy.landing.footerFacebook },
    ] satisfies { key: SocialRow['key']; href: string | null; label: string }[]
  ).flatMap(({ key, href, label }) => (href ? [{ key, href, label }] : []));

  // An upload from «الهوية البصرية» first, his file second — `brandImage()`.
  const avatar = brandImage(branding, 'mark');

  return (
    <main className="linkhub__page">
      {/*
        NOT a second `personJsonLd()`. `(site)/layout.tsx` emits the full
        `Person` — with `sameAs` already listing these four profiles — on every
        page of the marketing surface, and this page is outside that group, so
        the entity is not restated here either: `/about` is the page that
        declares itself the subject of that entity, and two pages claiming it
        would be two `ProfilePage`s for one person.

        The breadcrumb is the one thing genuinely true of this URL and nowhere
        else, so it is the one thing emitted.
      */}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: copy.course.breadcrumbHome, path: '/' },
          { name: c.pageTitle, path: '/links' },
        ])}
      />

      <header className="linkhub__head" style={{ '--lh-i': 0 } as React.CSSProperties}>
        {avatar ? (
          <div className="linkhub__avatar">
            {/*
              `priority` and `fetchPriority="high"`: this is the LCP element on
              a page that is opened cold from another platform's app browser,
              and `fetchPriority` is a SEPARATE switch Next does not derive from
              `priority` — without it the preload queues at Low.

              `sizes="112px"` matches the rendered box exactly. The source is
              128×128, so a 2× phone gets the file as-is and nothing is
              upscaled; asking for more than the box would fetch bytes no
              screen can show.

              The `alt` is unreachable on another stack — `avatar` is
              `getBrandAsset('mark')`, which answers `undefined` there, so this
              element does not exist at all. It goes through `tenantName()`
              anyway: the day an admin-uploaded avatar fills this slot the
              branch stops being dead, and an `alt` is the one piece of a
              picture a screen-reader user hears in full.
            */}
            <ThemedImage
              image={avatar}
              alt={tenantName(copy.site.instructor)}
              priority
              fetchPriority="high"
              sizes="112px"
            />
          </div>
        ) : null}

        {/*
          ⚠️ `tenantName()`, and this is the leak the gated image beside it made
          invisible. The stage behind this header is already behind `IS_AYMAN`
          in `(link)/layout.tsx` and the avatar above comes through
          `getBrandAsset('mark')`, so a non-Ayman `/links` dropped both pictures
          and then printed his NAME as the `<h1>`, with `c.verified` —
          «الحسابات الرسمية» — sitting directly under it as a verification
          badge. On a URL whose entire purpose is to say «ده هو حسابه الرسمي»,
          that is the platform certifying the wrong person.

          The two gates above it are why nobody caught it: the page LOOKED
          de-Aymanized, because the two things a reviewer looks for were gone.
        */}
        <h1 className="linkhub__name">{tenantName(c.title)}</h1>
        <p className="linkhub__role">{bySubject(c.role, subjectCopy.linkhub.role)}</p>

        <span className="linkhub__verified">
          <BadgeCheck size={14} aria-hidden="true" />
          {c.verified}
        </span>

        <p className="linkhub__lead">{c.lead}</p>
      </header>

      <section
        className="linkhub__group"
        aria-labelledby="linkhub-platform"
        style={{ '--lh-i': 1 } as React.CSSProperties}
      >
        <h2 className="linkhub__group-label" id="linkhub-platform">
          {c.groupPlatform}
        </h2>
        <ul className="linkhub__list">
          {/*
            His stack: the bio link is also what goes out in every WhatsApp
            reply to «عاوز التفاصيل», so the three rows that lead to a purchase
            ASK (year, then عربي/لغات) and end on the one course, revision
            month or book that answers it — see `linkhub-picker.tsx`. «نيوز»
            and «التأسيس» are dropped there: nobody asking for prices is
            looking for either, and every extra row pushes «تابعه» further
            below the fold on a phone.

            Every other stack keeps the plain list, untouched.
          */}
          {IS_AYMAN ? (
            <>
              <LinkhubPicker books={features.books} />
              <Row
                href="/register"
                internal
                icon={<Sparkles size={20} aria-hidden="true" />}
                title={c.registerTitle}
                note={c.registerNote}
              />
              <Row
                href="/about"
                internal
                icon={<UserRound size={20} aria-hidden="true" />}
                title={tenantSentence(c.aboutTitle)}
                note={c.aboutNote}
              />
            </>
          ) : (
          <>
          <Row
            href="/courses"
            internal
            primary
            icon={<GraduationCap size={20} aria-hidden="true" />}
            title={c.coursesTitle}
            note={bySubject(c.coursesNote, subjectCopy.linkhub.coursesNote)}
          />
          <Row
            href="/register"
            internal
            icon={<Sparkles size={20} aria-hidden="true" />}
            title={c.registerTitle}
            note={c.registerNote}
          />
          {/*
            «اطلب الكتاب» — above «التأسيس» and directly under «سجّل», because
            it is the only row on this page that leads to a transaction. Someone
            who arrived from a TikTok comment asking «الكتاب بيتباع فين؟» should
            not have to scroll past a glossary to find out.
          */}
          {features.books ? (
            <Row
              href="/books"
              internal
              icon={<BookMarked size={20} aria-hidden="true" />}
              title={c.booksTitle}
              note={c.booksNote}
            />
          ) : null}
          {/* «التأسيس» is the programming glossary, and `/essentials` 404s on
              a stack that does not teach code — a row to it there is a dead
              link at the top of the page every bio points at. */}
          {TEACHES_CODE ? (
            <Row
              href="/essentials"
              internal
              icon={<BookOpen size={20} aria-hidden="true" />}
              title={c.essentialsTitle}
              note={c.essentialsNote}
            />
          ) : null}
          <Row
            href="/news"
            internal
            icon={<Newspaper size={20} aria-hidden="true" />}
            title={c.newsTitle}
            note={bySubject(c.newsNote, subjectCopy.linkhub.newsNote)}
          />
          <Row
            href="/about"
            internal
            icon={<UserRound size={20} aria-hidden="true" />}
            /* «مين أيمن أبو العلا؟» — the name is inside the question, so this
               is `tenantSentence()` rather than `tenantName()`. `aboutNote`
               below says «الحكاية كاملة، والكورسات اللي بيدرّسها» and names
               nobody, so it is left exactly as it is. */
            title={tenantSentence(c.aboutTitle)}
            note={c.aboutNote}
          />
          </>
          )}
        </ul>
      </section>

      <section
        className="linkhub__group"
        aria-labelledby="linkhub-follow"
        style={{ '--lh-i': 2 } as React.CSSProperties}
      >
        <h2 className="linkhub__group-label" id="linkhub-follow">
          {c.groupFollow}
        </h2>
        {/* His stack: one row of round brand marks, side by side, no text —
            the four accounts fit on one line of a phone, and «تابعه» stops
            costing four rows of scroll. The name rides on `aria-label` and
            `title`, so nothing is lost to a screen reader or a long-press. */}
        {IS_AYMAN ? (
          <ul className="linkhub__socials">
            {social.map((row) => {
              const mark = SOCIAL_MARKS[row.key];
              return (
                <li key={row.key}>
                  <a
                    className="linkhub__social"
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${row.label} — ${c.opens}`}
                    title={row.label}
                    style={{ '--brand': inkBrand(mark) } as React.CSSProperties}
                  >
                    <SocialIcon mark={mark} size={24} />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
        <ul className="linkhub__list">
          {social.map((row) => {
            const mark = SOCIAL_MARKS[row.key];
            return (
              <Row
                key={row.key}
                href={row.href}
                brand={inkBrand(mark)}
                icon={<SocialIcon mark={mark} />}
                title={row.label}
                /*
                  The handle, read off the href rather than written into the
                  copy table — see `copy.linkhub`'s docblock. On a page whose
                  entire claim is «دي حساباته الرسمية», a handle that disagrees
                  with the link under it is the one error that matters.
                */
                note={handleOf(row.href)}
                noteIsHandle
              />
            );
          })}
        </ul>
        )}
      </section>

      <section
        className="linkhub__group"
        aria-labelledby="linkhub-talk"
        style={{ '--lh-i': 3 } as React.CSSProperties}
      >
        <h2 className="linkhub__group-label" id="linkhub-talk">
          {c.groupTalk}
        </h2>
        <ul className="linkhub__list">
          {/* Conditional since the shipped fallback went away: a deployment
              with no channel of its own renders no row, rather than a row
              pointing at Ayman's. */}
          {whatsappChannel ? (
            <Row
              href={whatsappChannel}
              brand={inkBrand(SOCIAL_MARKS.whatsapp)}
              icon={<SocialIcon mark={SOCIAL_MARKS.whatsapp} />}
              title={c.whatsappChannelTitle}
              note={c.whatsappChannelNote}
            />
          ) : null}
          {whatsappChat ? (
            <Row
              href={whatsappChat}
              brand={inkBrand(SOCIAL_MARKS.whatsapp)}
              icon={<SocialIcon mark={SOCIAL_MARKS.whatsapp} />}
              title={c.whatsappTitle}
              note={c.whatsappNote}
            />
          ) : null}
          {/* No fallback exists for these two, and inventing one would send a
              student to a stranger's group. Absent until an admin fills them
              in at `/admin/settings`. */}
          {contact.facebookGroup ? (
            <Row
              href={contact.facebookGroup}
              brand={inkBrand(SOCIAL_MARKS.facebook)}
              icon={<SocialIcon mark={SOCIAL_MARKS.facebook} />}
              title={c.facebookGroupTitle}
              note={c.facebookGroupNote}
            />
          ) : null}
          {contact.telegram ? (
            <Row
              href={contact.telegram}
              icon={<Sparkles size={20} aria-hidden="true" />}
              title={c.telegramTitle}
              note={c.telegramNote}
            />
          ) : null}
        </ul>
      </section>

      <footer className="linkhub__foot" style={{ '--lh-i': 4 } as React.CSSProperties}>
        <Link className="linkhub__foot-link" href="/">
          {c.site}
        </Link>
        <p className="linkhub__rights">{copy.landing.footerRights}</p>
      </footer>
    </main>
  );
}

type SocialRow = { key: SocialKey; href: string; label: string };

/**
 * The account name inside a profile URL — `@aymanaboelela1` for the YouTube
 * channel, `aymanaboelela2` for the Facebook page.
 *
 * Derived rather than stored, so it cannot disagree with the `href` beside it.
 * Returns an empty string for anything it does not recognise as a profile path
 * (a `wa.me` action, a channel invite), and the row then renders no second
 * line at all rather than a fragment of a URL.
 */
function handleOf(href: string): string {
  try {
    const segments = new URL(href).pathname.split('/').filter(Boolean);
    const last = segments.at(-1) ?? '';
    return last && last.length <= 40 ? (last.startsWith('@') ? last : `@${last}`) : '';
  } catch {
    return '';
  }
}

/**
 * One destination.
 *
 * `internal` picks `<Link>` over `<a>`: the platform rows stay inside the app
 * and should prefetch, while every off-site row is a plain anchor with
 * `rel="noopener noreferrer"` and a new tab — a student who taps «يوتيوب» from
 * a Facebook in-app browser and then wants the WhatsApp channel should still
 * have this page behind them.
 */
function Row({
  href,
  title,
  note,
  icon,
  brand,
  internal = false,
  primary = false,
  noteIsHandle = false,
}: {
  href: string;
  title: string;
  note: string;
  icon: React.ReactNode;
  brand?: string;
  internal?: boolean;
  primary?: boolean;
  noteIsHandle?: boolean;
}) {
  const className = `linkhub__row${primary ? ' linkhub__row--primary' : ''}`;
  const style = brand ? ({ '--brand': brand } as React.CSSProperties) : undefined;

  const body = (
    <>
      <span className="linkhub__tile">{icon}</span>
      <span className="linkhub__text">
        <span className="linkhub__title">{title}</span>
        {note ? (
          <span className={noteIsHandle ? 'linkhub__handle' : 'linkhub__note'}>{note}</span>
        ) : null}
      </span>
      {/*
        `ChevronLeft`, unflipped. The document is `dir="rtl"`, so "onward" is
        toward the left edge and this glyph already points there — the
        `.icon-inline` mirror helper would send it backwards.
      */}
      <ChevronLeft size={18} className="linkhub__chev" aria-hidden="true" />
    </>
  );

  return (
    <li>
      {internal ? (
        <Link className={className} style={style} href={href}>
          {body}
        </Link>
      ) : (
        <a
          className={className}
          style={style}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {body}
          <span className="sr-only">{c.opens}</span>
        </a>
      )}
    </li>
  );
}
