import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { loadConfig } from './config/app-config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres' as const,
        url: loadConfig().databaseUrl,
        autoLoadEntities: true,
        // Convenient for this kata; use migrations for a real production rollout.
        synchronize: true,
      }),
    }),
    CommonModule,
    AuthModule,
  ],
})
export class AppModule {}
