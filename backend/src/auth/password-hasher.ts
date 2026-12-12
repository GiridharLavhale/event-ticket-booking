import * as bcrypt from 'bcryptjs';

/** Port for password hashing so the algorithm can be swapped or faked in tests. */
export abstract class PasswordHasher {
  abstract hash(plain: string): Promise<string>;
  abstract verify(plain: string, hash: string): Promise<boolean>;
}

export class BcryptPasswordHasher extends PasswordHasher {
  constructor(private readonly rounds = 10) {
    super();
  }
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }
  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
