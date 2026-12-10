import { createZodDto } from 'nestjs-zod';
import {
  LiveChatMuteSchema,
  LiveChatPostSchema,
  LiveCreateSchema,
  LiveSettingsSchema,
  LiveTeacherChatPostSchema,
  LiveTransitionSchema,
} from '@ayman/contracts/live';

export class LiveCreateDto extends createZodDto(LiveCreateSchema) {}
export class LiveTransitionDto extends createZodDto(LiveTransitionSchema) {}
export class LiveSettingsDto extends createZodDto(LiveSettingsSchema) {}
export class LiveChatPostDto extends createZodDto(LiveChatPostSchema) {}
export class LiveTeacherChatPostDto extends createZodDto(LiveTeacherChatPostSchema) {}
export class LiveChatMuteDto extends createZodDto(LiveChatMuteSchema) {}
