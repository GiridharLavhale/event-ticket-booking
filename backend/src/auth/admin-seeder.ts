import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DuplicateEmailError } from '../common/errors';
import { AuthService } from './auth.service';
import { UserRepository } from './user.repository';

export const ADMIN_SEED_CONFIG = 'ADMIN_SEED_CONFIG';
export interface AdminSeedConfig { name: string; email?: string; password?: string }

/**
 * Public registration only creates regular users, so the first admin comes from
 * ADMIN_EMAIL / ADMIN_PASSWORD. Safe to run on every start and on every replica.
 */
@Injectable()
export class AdminSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeeder.name);

  constructor(
    private readonly auth: AuthService,
    private readonly users: UserRepository,
    @Inject(ADMIN_SEED_CONFIG) private readonly config: AdminSeedConfig,
  ) {}

  onApplicationBootstrap(): Promise<void> {
    return this.seed();
  }

  async seed(): Promise<void> {
    const { email, password, name } = this.config;
    if (!email || !password) return;
    if (await this.users.findByEmail(email.trim().toLowerCase())) return;

    try {
      await this.auth.registerWithRole({ name, email, password }, 'ADMIN');
      this.logger.log(`Seeded admin account ${email}`);
    } catch (error) {
      if (error instanceof DuplicateEmailError) return; // another replica won the race
      throw error;
    }
  }
}
