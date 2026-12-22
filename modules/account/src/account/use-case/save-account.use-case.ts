import { Result, UseCase } from '@poupig/shared';
import { Account, AccountErrors, AccountType } from '../model';
import { AccountRepository } from '../provider';

export interface SaveAccountIn {
  id: string;
  userId: string;
  name: string;
  description?: string;
  type: AccountType;
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

export interface SaveAccountOut {
  id: string;
}

/**
 * Creates or updates an `account`, decided by whether `data.id` already exists.
 *
 * The `id` is always provided by the caller (the backend controller decides whether it is
 * freshly generated for a `POST` or taken from the route param for a `PUT` — out of scope here).
 *
 * Flow (each step short-circuits on the first `Result` failure):
 * - not found by id -> creation: reject a duplicated name for the same user, then persist.
 * - found by id -> update: reject if the account does not belong to `data.userId`, reject a
 *   duplicated name when it is changing, then apply the changes and persist.
 */
export class SaveAccountUseCase implements UseCase<SaveAccountIn, SaveAccountOut> {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(data: SaveAccountIn): Promise<Result<SaveAccountOut>> {
    const existing = await this.accountRepository.findById(data.id);

    if (existing.isFailure) {
      return existing.errors.includes(AccountErrors.NOT_FOUND) ? this.create(data) : existing.withFail;
    }

    return this.update(existing.instance, data);
  }

  private async create(data: SaveAccountIn): Promise<Result<SaveAccountOut>> {
    const duplicate = await this.accountRepository.findByUserIdAndName(data.userId, data.name);
    if (duplicate.isOk) {
      return Result.fail(AccountErrors.DUPLICATE_NAME);
    }
    if (!duplicate.errors.includes(AccountErrors.NOT_FOUND)) {
      return duplicate.withFail;
    }

    const accountResult = Account.tryCreate({
      id: data.id,
      userId: data.userId,
      name: data.name,
      description: data.description,
      type: data.type,
      accountNumber: data.accountNumber,
      agency: data.agency,
      financialInstitution: data.financialInstitution,
      color: data.color,
      icon: data.icon,
      isActive: true,
    });
    if (accountResult.isFailure) {
      return accountResult.withFail;
    }
    const account = accountResult.instance;

    const persisted = await this.accountRepository.create(account);
    if (persisted.isFailure) {
      return persisted.withFail;
    }

    return Result.ok({ id: account.id });
  }

  private async update(existing: Account, data: SaveAccountIn): Promise<Result<SaveAccountOut>> {
    if (existing.userId !== data.userId) {
      return Result.fail(AccountErrors.FORBIDDEN);
    }

    const isNameChanging = existing.name !== data.name?.trim();
    if (isNameChanging) {
      const duplicate = await this.accountRepository.findByUserIdAndName(data.userId, data.name);
      if (duplicate.isOk && duplicate.instance.id !== existing.id) {
        return Result.fail(AccountErrors.DUPLICATE_NAME);
      }
      if (duplicate.isFailure && !duplicate.errors.includes(AccountErrors.NOT_FOUND)) {
        return duplicate.withFail;
      }
    }

    const updatedResult = existing.cloneWith({
      name: data.name,
      description: data.description,
      type: data.type,
      accountNumber: data.accountNumber,
      agency: data.agency,
      financialInstitution: data.financialInstitution,
      color: data.color,
      icon: data.icon,
      isActive: data.isActive ?? existing.isActive,
      updatedAt: new Date(),
    });
    if (updatedResult.isFailure) {
      return updatedResult.withFail;
    }
    const updated = updatedResult.instance;

    const persisted = await this.accountRepository.update(updated);
    if (persisted.isFailure) {
      return persisted.withFail;
    }

    return Result.ok({ id: updated.id });
  }
}
