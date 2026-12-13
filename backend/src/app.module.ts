import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { BookingsModule } from './bookings/bookings.module';
import { EventsModule } from './events/events.module';
import { loadConfig } from './config/app-config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres' as const,
        url: loadConfig().databaseUrl,
        autoLoadEntities: true,
        // Convenient for this kata; use migrations for a real production rollout.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    CommonModule,
    AuthModule,
    EventsModule,
    BookingsModule,
  ],
})
export class AppModule {}
