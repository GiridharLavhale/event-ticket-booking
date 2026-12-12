import { Transform, Type } from 'class-transformer';
import {
  IsDate, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min,
} from 'class-validator';
import { EVENT_CATEGORIES, EventCategory } from '../event.model';

export class CreateEventDto {
  @IsString() @IsNotEmpty() @MaxLength(30)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'code may only contain letters, digits, "-" and "_"' })
  code!: string;

  @IsString() @IsNotEmpty() @MaxLength(150)
  name!: string;

  @IsString() @IsNotEmpty() @MaxLength(150)
  venue!: string;

  @IsIn(EVENT_CATEGORIES as readonly string[], { message: `category must be one of: ${EVENT_CATEGORIES.join(', ')}` })
  category!: EventCategory;

  @Type(() => Date) @IsDate({ message: 'startsAt must be a valid ISO date-time' })
  startsAt!: Date;

  /** Ticket price in major currency units, at most 2 decimals. */
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  price!: number;

  @IsInt() @Min(0)
  seatsAvailable!: number;
}

/**
 * Every field is optional on update. Seats are changed through
 * POST /events/:id/add-seats, never through a plain update.
 */
export class UpdateEventDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(30)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'code may only contain letters, digits, "-" and "_"' })
  code?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(150)
  name?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(150)
  venue?: string;

  @IsOptional() @IsIn(EVENT_CATEGORIES as readonly string[], { message: `category must be one of: ${EVENT_CATEGORIES.join(', ')}` })
  category?: EventCategory;

  @IsOptional() @Type(() => Date) @IsDate({ message: 'startsAt must be a valid ISO date-time' })
  startsAt?: Date;

  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  price?: number;
}

export class AddSeatsDto {
  @IsInt() @Min(1)
  seats!: number;
}

/** A date-only value ("2026-07-31") as an upper bound means "until the end of that day (UTC)". */
const toEndOfDayIfDateOnly = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  const text = String(value);
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T23:59:59.999Z` : text);
};

export class SearchEventsDto {
  @IsOptional() @IsString() @MaxLength(150)
  name?: string;

  @IsOptional() @IsString() @MaxLength(150)
  venue?: string;

  @IsOptional() @IsIn(EVENT_CATEGORIES as readonly string[])
  category?: EventCategory;

  @IsOptional() @Type(() => Date) @IsDate()
  dateFrom?: Date;

  @IsOptional() @Transform(toEndOfDayIfDateOnly) @IsDate()
  dateTo?: Date;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  minPrice?: number;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  maxPrice?: number;
}
