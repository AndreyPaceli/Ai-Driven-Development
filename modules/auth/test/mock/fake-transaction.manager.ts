import { TransactionContext, TransactionManager } from '@poupig/shared';
import { InMemoryPasswordRepository } from './in-memory-password.repository';
import { InMemoryUserRepository } from './in-memory-user.repository';

/**
 * In-memory transaction manager that gives real rollback semantics: it snapshots
 * the backing maps of the repositories before running the operation and restores
 * them if the operation throws, so tests can assert atomic all-or-nothing writes.
 */
export class FakeTransactionManager implements TransactionManager {
  constructor(
    private readonly userRepository: InMemoryUserRepository,
    private readonly passwordRepository: InMemoryPasswordRepository,
  ) {}

  async runInTransaction<T>(operation: (context: TransactionContext) => Promise<T>): Promise<T> {
    const userSnapshot = new Map(this.userRepository.items);
    const passwordSnapshot = new Map(this.passwordRepository.items);

    try {
      return await operation({});
    } catch (error) {
      this.userRepository.items.clear();
      for (const [key, value] of userSnapshot) {
        this.userRepository.items.set(key, value);
      }

      this.passwordRepository.items.clear();
      for (const [key, value] of passwordSnapshot) {
        this.passwordRepository.items.set(key, value);
      }

      throw error;
    }
  }
}
