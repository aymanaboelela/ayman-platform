import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SessionDeviceService } from './session-device.service';

@Module({
  // No controller: the student's own «أجهزتي» routes were removed — a
  // student freeing their own device slot was the device-limit loophole
  // (`./device-hold.ts`). Operators reach this service through
  // `admin/students`.
  providers: [
    // `SessionDeviceService` is typed against the raw generated
    // `PrismaClient`, not `PrismaService`, so it can also be constructed
    // directly in `auth.config.ts` (which has no Nest container and only a
    // hand-built `PrismaClient`) without a second implementation. A
    // `PrismaService` instance satisfies that type via inheritance
    // (`PrismaService extends PrismaClient`), so this factory just forwards
    // Nest's globally-provided instance through.
    {
      provide: SessionDeviceService,
      useFactory: (prisma: PrismaService) => new SessionDeviceService(prisma),
      inject: [PrismaService],
    },
  ],
  exports: [SessionDeviceService],
})
export class SessionsModule {}
