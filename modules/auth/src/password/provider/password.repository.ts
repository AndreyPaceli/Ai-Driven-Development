import { Result, TransactionContext } from '@poupig/shared';
import { Password } from '../model';

export interface PasswordRepository {
  /**
   * Persists a password linked to a user. `userId` establishes the 1:1
   * relation (Password.userId -> User.id). Runs inside the given transaction
   * context when provided, so it can share the atomic write with the user.
   */
  create(password: Password, userId: string, tx?: TransactionContext): Promise<Result<void>>;

  /**
   * Finds the password linked to the given user (1:1 relation).
   */
  findByUserId(userId: string): Promise<Result<Password>>;
}
