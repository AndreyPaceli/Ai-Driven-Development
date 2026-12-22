import { CrudRepository, Result } from '@poupig/shared';
import { Account } from '../model';

export interface AccountRepository extends CrudRepository<Account> {
  /**
   * Not part of the generic `CrudRepository` — needed by `SaveAccountUseCase` to
   * enforce that an account name is unique per user, both on creation and update.
   */
  findByUserIdAndName(userId: string, name: string): Promise<Result<Account>>;
}
