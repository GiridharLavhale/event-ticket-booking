import { NewUser, User } from './user.model';

/** Persistence port for users (Dependency Inversion: services depend on this, not on TypeORM). */
export abstract class UserRepository {
  abstract findByEmail(email: string): Promise<User | null>;
  abstract findById(id: string): Promise<User | null>;
  abstract create(data: NewUser): Promise<User>;
}
