import { JwtService } from '@nestjs/jwt';
import { FakePasswordHasher } from '../../test/fakes/fake-password-hasher';
import { InMemoryUserRepository } from '../../test/fakes/in-memory-user.repository';
import { DuplicateEmailError } from '../common/errors';
import { AdminSeeder } from './admin-seeder';
import { AuthService } from './auth.service';
import { NewUser, User } from './user.model';

describe('AdminSeeder', () => {
  const config = { name: 'Root', email: 'Admin@Example.com', password: 'admin-pass-123' };
  let users: InMemoryUserRepository;
  let auth: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    auth = new AuthService(users, new FakePasswordHasher(), new JwtService({ secret: 's' }));
  });

  it('creates the configured admin when it does not exist yet', async () => {
    await new AdminSeeder(auth, users, config).seed();
    expect(users.users).toHaveLength(1);
    expect(users.users[0]).toMatchObject({ email: 'admin@example.com', role: 'ADMIN', name: 'Root' });
  });

  it('does nothing when the admin already exists', async () => {
    const seeder = new AdminSeeder(auth, users, config);
    await seeder.seed();
    await seeder.seed();
    expect(users.users).toHaveLength(1);
  });

  it('does nothing when no admin credentials are configured', async () => {
    await new AdminSeeder(auth, users, { name: 'Root' }).seed();
    expect(users.users).toHaveLength(0);
  });

  it('tolerates another replica creating the admin at the same moment', async () => {
    class RacingRepo extends InMemoryUserRepository {
      async findByEmail(): Promise<User | null> { return null; }
      async create(_: NewUser): Promise<User> { throw new DuplicateEmailError(); }
    }
    const racing = new RacingRepo();
    const racingAuth = new AuthService(racing, new FakePasswordHasher(), new JwtService({ secret: 's' }));
    await expect(new AdminSeeder(racingAuth, racing, config).seed()).resolves.toBeUndefined();
  });
});
