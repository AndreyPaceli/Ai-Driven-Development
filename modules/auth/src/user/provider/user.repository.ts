import { CreateRepository, Result } from '@poupig/shared';
import { User } from '../model';

export interface UserRepository extends CreateRepository<User> {
  findByEmail(email: string): Promise<Result<User>>;
}
