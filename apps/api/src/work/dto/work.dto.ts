import {
  MeetingNoteKind,
  MeetingRsvp,
  MeetingStatus,
  TaskPriority,
  TaskStatus,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ListQueryDto } from '../../common/dto/list-query.dto';

export class WorkListQueryDto extends ListQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}

export class CreateMeetingDto {
  @IsString() @MinLength(3) @MaxLength(160) title: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsString() @MaxLength(200) location?: string;
  @IsDateString() startsAt: string;
  @IsDateString() endsAt: string;
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  participantIds: string[];
}

export class UpdateMeetingDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(160) title?: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsString() @MaxLength(200) location?: string;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsEnum(MeetingStatus) status?: MeetingStatus;
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  participantIds?: string[];
}

export class RsvpDto {
  @IsEnum(MeetingRsvp) rsvp: MeetingRsvp;
}

export class CreateAgendaItemDto {
  @IsString() @MinLength(1) @MaxLength(240) title: string;
  @IsOptional() @IsString() @MaxLength(5000) details?: string;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  position?: number;
}

export class CreateMeetingNoteDto {
  @IsEnum(MeetingNoteKind) kind: MeetingNoteKind;
  @IsString() @MinLength(1) @MaxLength(10000) body: string;
  @IsOptional() @IsString() agendaItemId?: string;
}

export class CreateDecisionDto {
  @IsString() @MinLength(1) @MaxLength(5000) body: string;
  @IsOptional() @IsString() agendaItemId?: string;
}

export class CreateTaskDto {
  @IsString() @MinLength(3) @MaxLength(200) title: string;
  @IsOptional() @IsString() @MaxLength(10000) description?: string;
  @IsOptional() @IsEnum(TaskPriority) priority?: TaskPriority;
  @IsOptional() @IsDateString() dueAt?: string;
  @IsOptional() @IsString() meetingId?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsString() agendaItemId?: string;
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  assigneeIds: string[];
}

export class UpdateTaskDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(200) title?: string;
  @IsOptional() @IsString() @MaxLength(10000) description?: string;
  @IsOptional() @IsEnum(TaskPriority) priority?: TaskPriority;
  @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @IsOptional() @IsDateString() dueAt?: string | null;
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  assigneeIds?: string[];
}

export class CreateTaskCommentDto {
  @IsString() @MinLength(1) @MaxLength(5000) body: string;
}

export class LinkFileDto {
  @IsString() fileId: string;
}

const toBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true' || value === '1';

export class TaskListQueryDto extends WorkListQueryDto {
  @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @IsOptional() @IsEnum(TaskPriority) priority?: TaskPriority;
  @IsOptional() @IsString() @MaxLength(64) assigneeId?: string;
  @IsOptional() @IsString() @MaxLength(64) projectId?: string;
  @IsOptional() @Transform(toBoolean) @IsBoolean() mine?: boolean;
  @IsOptional() @Transform(toBoolean) @IsBoolean() overdue?: boolean;
}
