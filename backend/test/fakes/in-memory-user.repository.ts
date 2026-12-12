import { NewUser, User } from '../../src/auth/user.model';
import { UserRepository } from '../../src/auth/user.repository';

/** Test double: lets service unit tests run without a database. */
export class InMemoryUserRepository extends UserRepository {
  readonly users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: NewUser): Promise<User> {
    const user: User = { ...data, id: `user-${this.users.length + 1}`, createdAt: new Date() };
    this.users.push(user);
    return user;
  }
}
