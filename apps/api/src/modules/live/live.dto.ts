import { createZodDto } from 'nestjs-zod';
import { LiveCreateSchema, LiveTransitionSchema } from '@ayman/contracts/live';

export class LiveCreateDto extends createZodDto(LiveCreateSchema) {}
export class LiveTransitionDto extends createZodDto(LiveTransitionSchema) {}
