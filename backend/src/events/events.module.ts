import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingEntity } from '../bookings/booking.entity';
import { EventEntity } from './event.entity';
import { EventRepository } from './event.repository';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { TypeOrmEventRepository } from './typeorm-event.repository';

@Module({
  imports: [TypeOrmModule.forFeature([EventEntity, BookingEntity])],
  controllers: [EventsController],
  providers: [EventsService, { provide: EventRepository, useClass: TypeOrmEventRepository }],
  exports: [EventRepository, EventsService],
})
export class EventsModule {}
