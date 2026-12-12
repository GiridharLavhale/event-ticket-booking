import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../events/events.module';
import { BookingEntity } from './booking.entity';
import { BookingRepository } from './booking.repository';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { TypeOrmBookingRepository } from './typeorm-booking.repository';

@Module({
  imports: [TypeOrmModule.forFeature([BookingEntity]), EventsModule],
  controllers: [BookingsController],
  providers: [BookingsService, { provide: BookingRepository, useClass: TypeOrmBookingRepository }],
})
export class BookingsModule {}
