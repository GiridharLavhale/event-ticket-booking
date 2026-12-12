import { PasswordHasher } from '../../src/auth/password-hasher';

/** Deterministic, instant hasher for unit tests (never use outside tests). */
export class FakePasswordHasher extends PasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }
  async verify(plain: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plain}`;
  }
}
