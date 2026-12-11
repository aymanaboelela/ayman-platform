import '../../(admin)/admin/live/live.css';
import { liveCopy } from '@ayman/contracts/copy/live';
import type { LiveAdminState, LiveSessionAdmin } from '@ayman/contracts/live';
import { LiveStudio } from '../../(admin)/admin/live/studio';

/**
 * `/dev/live` — «البث المباشر» with a fixed channel and fixed broadcasts, for
 * designing the screen without a Google project, a connected channel or the
 * API (the playlist picker's read fails here and says so). 404 in production
 * (`isDevOnlyRoute`).
 */
const COURSE = { id: '11111111-1111-4111-8111-111111111111', title: 'برمجة — تانية ثانوي' };
const SETTINGS: LiveSessionAdmin['settings'] = {
  description: liveCopy.admin.descriptionTemplate('https://example.com'),
  categoryId: '27',
  tags: ['بايثون', 'مراجعة'],
  privacy: 'unlisted',
  enableDvr: true,
  latency: 'ultraLow',
  autoStart: true,
  autoStop: true,
  privacyAfterEnd: null,
  chatEnabled: true,
  youtubeChatIn: false,
  teacherToYoutube: false,
  studentsToYoutube: false,
  thumbnailSetAt: null,
  audience: 'subscribers',
  audienceMonthId: null,
  madeForKids: false,
  language: 'ar',
  playlistId: null,
  test: false,
  ads: null,
  chatSlowSeconds: 0,
  chatSubscribersOnly: false,
  lessonId: null,
  lessonCourseId: null,
};
const at = (minutes: number) => new Date(Date.UTC(2026, 11, 11, 18, 0) + minutes * 60_000).toISOString();
const session = (id: number, over: Partial<LiveSessionAdmin>): LiveSessionAdmin => ({
  id: `0000000${id}-0000-4000-8000-000000000000`,
  title: 'مراجعة ليلة الامتحان',
  courses: [COURSE],
  audienceMonth: null,
  status: 'scheduled',
  signal: null,
  concurrentViewers: null,
  scheduledStartAt: null,
  startedAt: null,
  endedAt: null,
  deleteAfterHours: 24,
  scheduledDeleteAt: null,
  mirror: 'none',
  ingest: null,
  lastError: null,
  createdAt: at(-60),
  settings: SETTINGS,
  shareUrl: null,
  ...over,
});

const state: LiveAdminState = {
  channel: { id: 'UCxxxxxxxxxxxxxxxxxxxxxx', title: 'قناة المادة' },
  connectConfigured: true,
  studioEnabled: true,
  courses: [{ ...COURSE, year: 2, months: [], sections: [{ id: '22222222-2222-4222-8222-222222222222', title: 'الوحدة الرابعة' }] }],
  sessions: [
    session(1, {
      title: 'تجربة الصوت والصورة',
      status: 'waiting',
      ingest: { rtmpUrl: 'rtmp://a.rtmp.youtube.com/live2', backupRtmpUrl: null, streamKey: 'abcd-efgh-ijkl-mnop' },
      settings: { ...SETTINGS, test: true },
    }),
    session(2, { status: 'live', startedAt: at(-20), concurrentViewers: 312, signal: 'good', settings: { ...SETTINGS, ads: 'on', chatSlowSeconds: 10 } }),
    session(3, { title: 'حل امتحان الشهر', status: 'ended', startedAt: at(-1500), endedAt: at(-1410), scheduledDeleteAt: at(30), mirror: 'ready' }),
  ],
  descriptionTemplate: liveCopy.admin.descriptionTemplate('https://example.com'),
  defaultDescription: liveCopy.admin.descriptionTemplate('https://example.com'),
  mirrorEnabled: true,
};

export default function LivePreview() {
  return (
    <main dir="rtl" style={{ maxInlineSize: '64rem', marginInline: 'auto', padding: '1.5rem' }}>
      <LiveStudio state={state} callback={null} canPublish />
    </main>
  );
}
