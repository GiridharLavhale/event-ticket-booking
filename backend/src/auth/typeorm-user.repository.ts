import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../common/db-errors';
import { DuplicateEmailError } from '../common/errors';
import { NewUser, User } from './user.model';
import { UserEntity } from './user.entity';
import { UserRepository } from './user.repository';

@Injectable()
export class TypeOrmUserRepository extends UserRepository {
  constructor(@InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>) {
    super();
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOneBy({ email });
  }

  findById(id: string): Promise<User | null> {
    return this.repo.findOneBy({ id });
  }

  async create(data: NewUser): Promise<User> {
    try {
      return await this.repo.save(this.repo.create(data));
    } catch (error) {
      // Two simultaneous registrations can both pass the service check; the DB constraint decides.
      if (isUniqueViolation(error)) throw new DuplicateEmailError();
      throw error;
    }
  }
}
