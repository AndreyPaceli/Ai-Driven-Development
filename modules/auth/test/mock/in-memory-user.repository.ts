import { Result, TransactionContext } from '@poupig/shared';
import { User, UserErrors, UserRepository } from '../../src/user';

export class InMemoryUserRepository implements UserRepository {
  readonly items = new Map<string, User>();
  failOnCreate = false;

  async create(entity: User, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnCreate) {
      return Result.fail('USER_CREATE_FAILED');
    }
    this.items.set(entity.id, entity);
    return Result.ok();
  }

  async findByEmail(email: string): Promise<Result<User>> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.items.values()) {
      if (user.email === normalized) {
        return Result.ok(user);
      }
    }
    return Result.fail(UserErrors.NOT_FOUND);
  }
}
