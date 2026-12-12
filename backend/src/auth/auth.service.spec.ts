import { JwtService } from '@nestjs/jwt';
import { FakePasswordHasher } from '../../test/fakes/fake-password-hasher';
import { InMemoryUserRepository } from '../../test/fakes/in-memory-user.repository';
import { DuplicateEmailError, InvalidCredentialsError } from '../common/errors';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let jwt: JwtService;
  let service: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    jwt = new JwtService({ secret: 'unit-test-secret', signOptions: { expiresIn: '1h' } });
    service = new AuthService(users, new FakePasswordHasher(), jwt);
  });

  describe('register', () => {
    it('creates a USER with a hashed password and returns a token', async () => {
      const result = await service.register({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });

      expect(result.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(users.users[0].passwordHash).toBe('hashed:secret123');
      expect(jwt.verify(result.accessToken)).toMatchObject({ sub: result.user.id, role: 'USER' });
    });

    it('normalises the email to lower case', async () => {
      const result = await service.register({ name: 'Asha', email: 'ASHA@Example.com', password: 'secret123' });
      expect(result.user.email).toBe('asha@example.com');
    });

    it('rejects an email that is already registered', async () => {
      await service.register({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });
      await expect(
        service.register({ name: 'Other', email: 'Asha@example.com', password: 'another123' }),
      ).rejects.toBeInstanceOf(DuplicateEmailError);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await service.register({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });
    });

    it('returns a token for valid credentials', async () => {
      const result = await service.login({ email: 'asha@example.com', password: 'secret123' });
      expect(jwt.verify(result.accessToken)).toMatchObject({ role: 'USER' });
    });

    it('rejects a wrong password', async () => {
      await expect(service.login({ email: 'asha@example.com', password: 'nope' })).rejects.toBeInstanceOf(
        InvalidCredentialsError,
      );
    });

    it('rejects an unknown email with the same error (no user enumeration)', async () => {
      await expect(service.login({ email: 'ghost@example.com', password: 'secret123' })).rejects.toBeInstanceOf(
        InvalidCredentialsError,
      );
    });
  });
});
