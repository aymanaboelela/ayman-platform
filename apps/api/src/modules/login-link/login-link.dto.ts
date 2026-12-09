import { createZodDto } from 'nestjs-zod';
import { LoggedOutQuerySchema, LoginLinkBulkSchema } from '@ayman/contracts/admin/login-link';

export class LoggedOutQueryDto extends createZodDto(LoggedOutQuerySchema) {}
export class LoginLinkBulkDto extends createZodDto(LoginLinkBulkSchema) {}
