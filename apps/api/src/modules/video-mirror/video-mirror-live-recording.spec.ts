/**
 * «البث المباشر» — a finished broadcast's recording rides the same queue,
 * last in line, and a broadcast deleted WHILE its copy was being made must
 * not leave that copy in the bucket (unless a lecture uses the same id).
 */
import { Logger } from '@nestjs/common';
import { mirrorPrefix } from '@ayman/contracts/video';
import { VideoMirrorService } from './video-mirror.service';

function build(options: { statusAfter: 'ended' | 'deleted'; lessonUses?: number }) {
  const pulled: string[] = [];
  const deleted: string[] = [];
  const service = Object.create(VideoMirrorService.prototype) as VideoMirrorService;
  Object.assign(service, {
    logger: new Logger('video-mirror-live-spec'),
    running: false,
    renewTimer: null,
    config: {},
    pullsFromYouTube: true,
    storage: {
      listMirroredIds: async () => new Set<string>(),
      deletePrefix: async (prefix: string) => void deleted.push(prefix),
    },
    redis: { set: async () => 'OK', pexpire: async () => 1, del: async () => 1 },
    prisma: {
      lessonVideo: { findFirst: async () => null, count: async () => options.lessonUses ?? 0 },
      lessonResource: { findFirst: async () => null, count: async () => 0 },
      liveSession: {
        findFirst: async () => ({ id: 'live-1', broadcastId: 'bcast111111', mirrorAttempts: 0 }),
        update: async () => ({}),
        updateMany: async () => ({ count: 1 }),
        findUnique: async () => ({ status: options.statusAfter }),
      },
    },
    mirrorOne: async (id: string) => void pulled.push(id),
  });
  return { service, pulled, deleted };
}

describe('VideoMirrorService — a live recording', () => {
  it('is claimed once lectures and materials are clear, and copied', async () => {
    const { service, pulled, deleted } = build({ statusAfter: 'ended' });
    await service.tick();
    expect(pulled).toEqual(['bcast111111']);
    expect(deleted).toEqual([]);
  });

  it('is taken back out of the bucket when the broadcast was deleted mid-copy', async () => {
    const { service, deleted } = build({ statusAfter: 'deleted' });
    await service.tick();
    expect(deleted).toEqual([mirrorPrefix('bcast111111')]);
  });

  it('stays when a lecture uses the same video', async () => {
    const { service, deleted } = build({ statusAfter: 'deleted', lessonUses: 1 });
    await service.tick();
    expect(deleted).toEqual([]);
  });
});
