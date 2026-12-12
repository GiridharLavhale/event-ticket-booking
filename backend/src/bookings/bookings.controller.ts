import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/auth.decorators';
import {
  BookingResponse, BookingViewResponse, toBookingResponse, toBookingViewResponse,
} from './booking.mapper';
import { BookingsService } from './bookings.service';
import { BookTicketsDto } from './dto/booking.dto';

@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('events/:id/book')
  async book(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() dto: BookTicketsDto,
  ): Promise<BookingResponse> {
    return toBookingResponse(await this.bookings.book(user.id, eventId, dto.tickets));
  }

  @Get('bookings/me')
  async mine(@CurrentUser() user: AuthenticatedUser): Promise<BookingViewResponse[]> {
    return (await this.bookings.listMine(user.id)).map(toBookingViewResponse);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(200)
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ): Promise<BookingResponse> {
    return toBookingResponse(await this.bookings.cancel(user.id, bookingId));
  }
}
