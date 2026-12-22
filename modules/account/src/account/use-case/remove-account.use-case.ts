import { Result, UseCase } from '@poupig/shared';
import { AccountErrors } from '../model';
import { AccountRepository } from '../provider';

export interface RemoveAccountIn {
  id: string;
  userId: string;
}

/**
 * Permanently removes an `account` owned by `userId` (hard delete —
 * `repository.delete`, physical removal). Deactivating an account without
 * removing it is a separate concern, handled by `SaveAccountUseCase`
 * (`isActive` toggled through the regular update flow); this use case is
 * only for the user-initiated, irreversible "excluir" action.
 */
export class RemoveAccountUseCase implements UseCase<RemoveAccountIn, void> {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(data: RemoveAccountIn): Promise<Result<void>> {
    const existing = await this.accountRepository.findById(data.id);
    if (existing.isFailure) {
      return Result.fail(AccountErrors.NOT_FOUND);
    }
    const account = existing.instance;

    if (account.userId !== data.userId) {
      return Result.fail(AccountErrors.FORBIDDEN);
    }

    const removed = await this.accountRepository.delete(account.id);
    if (removed.isFailure) {
      return removed.withFail;
    }

    return Result.ok();
  }
}
