import { Result, TransactionContext } from '@poupig/shared';
import { Password, PasswordRepository } from '../../src/password';

export class InMemoryPasswordRepository implements PasswordRepository {
  readonly items = new Map<string, { password: Password; userId: string }>();
  failOnCreate = false;
  failOnFindByUserId = false;

  async create(password: Password, userId: string, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnCreate) {
      return Result.fail('PASSWORD_CREATE_FAILED');
    }
    this.items.set(password.id, { password, userId });
    return Result.ok();
  }

  async findByUserId(userId: string): Promise<Result<Password>> {
    if (this.failOnFindByUserId) {
      return Result.fail('PASSWORD_NOT_FOUND');
    }
    for (const entry of this.items.values()) {
      if (entry.userId === userId) {
        return Result.ok(entry.password);
      }
    }
    return Result.fail('PASSWORD_NOT_FOUND');
  }
}
