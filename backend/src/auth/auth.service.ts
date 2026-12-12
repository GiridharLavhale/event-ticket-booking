import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DuplicateEmailError, InvalidCredentialsError } from '../common/errors';
import { PasswordHasher } from './password-hasher';
import { PublicUser, Role, User } from './user.model';
import { UserRepository } from './user.repository';

export interface RegisterInput { name: string; email: string; password: string }
export interface LoginInput { email: string; password: string }
export interface AuthResult { accessToken: string; user: PublicUser }
export interface JwtPayload { sub: string; role: Role }

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  /** Registers a regular user. Admins are provisioned separately (see AdminSeeder). */
  async register(input: RegisterInput): Promise<AuthResult> {
    return this.registerWithRole(input, 'USER');
  }

  async registerWithRole(input: RegisterInput, role: Role): Promise<AuthResult> {
    const email = this.normaliseEmail(input.email);
    if (await this.users.findByEmail(email)) throw new DuplicateEmailError();

    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({ name: input.name.trim(), email, passwordHash, role });
    return this.issueToken(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(this.normaliseEmail(input.email));
    // Same error for unknown email and wrong password: do not leak which accounts exist.
    if (!user || !(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }
    return this.issueToken(user);
  }

  private issueToken(user: User): AuthResult {
    const payload: JwtPayload = { sub: user.id, role: user.role };
    const { passwordHash: _omit, ...publicUser } = user;
    return { accessToken: this.jwt.sign(payload), user: publicUser };
  }

  private normaliseEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
