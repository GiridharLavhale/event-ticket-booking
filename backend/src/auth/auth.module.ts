import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadConfig } from '../config/app-config';
import { AdminSeeder, ADMIN_SEED_CONFIG } from './admin-seeder';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { BcryptPasswordHasher, PasswordHasher } from './password-hasher';
import { RolesGuard } from './roles.guard';
import { TypeOrmUserRepository } from './typeorm-user.repository';
import { UserEntity } from './user.entity';
import { UserRepository } from './user.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.registerAsync({
      useFactory: () => {
        const config = loadConfig();
        return { secret: config.jwtSecret, signOptions: { expiresIn: config.jwtExpiresIn } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AdminSeeder,
    { provide: ADMIN_SEED_CONFIG, useFactory: () => loadConfig().admin },
    { provide: UserRepository, useClass: TypeOrmUserRepository },
    { provide: PasswordHasher, useFactory: () => new BcryptPasswordHasher(loadConfig().bcryptRounds) },
    // Both guards are global; JwtAuthGuard must be registered first.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, UserRepository],
})
export class AuthModule {}
