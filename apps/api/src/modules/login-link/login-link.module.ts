import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module';
import { WhatsappDeviceService } from '../marketing/whatsapp-device.service';
import { LoginLinkController } from './login-link.controller';
import { LoginLinkService } from './login-link.service';

/**
 * «رابط دخول» — the admin half. `WhatsappDeviceService` is provided here, not
 * imported from `MarketingModule`, for the reason `PasswordResetModule` gives:
 * only the stateless sidecar client is needed, not the campaign runner and its
 * Redis. The bulk send still goes through that runner — as a campaign row.
 */
@Module({
  imports: [AuditModule],
  controllers: [LoginLinkController],
  providers: [LoginLinkService, WhatsappDeviceService],
})
export class LoginLinkModule {}
