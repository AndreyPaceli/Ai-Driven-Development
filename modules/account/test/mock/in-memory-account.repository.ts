import { Result, TransactionContext } from '@poupig/shared';
import { Account, AccountErrors, AccountRepository } from '../../src/account';

export class InMemoryAccountRepository implements AccountRepository {
  readonly items = new Map<string, Account>();
  failOnCreate = false;
  failOnUpdate = false;

  async create(entity: Account, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnCreate) {
      return Result.fail('ACCOUNT_CREATE_FAILED');
    }
    this.items.set(entity.id, entity);
    return Result.ok();
  }

  async update(entity: Account, _tx?: TransactionContext): Promise<Result<void>> {
    if (this.failOnUpdate) {
      return Result.fail('ACCOUNT_UPDATE_FAILED');
    }
    this.items.set(entity.id, entity);
    return Result.ok();
  }

  async findById(id: string): Promise<Result<Account>> {
    const account = this.items.get(id);
    if (!account) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }
    return Result.ok(account);
  }

  async delete(id: string, _tx?: TransactionContext): Promise<Result<void>> {
    this.items.delete(id);
    return Result.ok();
  }

  async findByUserIdAndName(userId: string, name: string): Promise<Result<Account>> {
    const normalized = name.trim();
    for (const account of this.items.values()) {
      if (account.userId === userId && account.name === normalized) {
        return Result.ok(account);
      }
    }
    return Result.fail(AccountErrors.NOT_FOUND);
  }
}
