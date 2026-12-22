import { AccountType } from '../model';

/**
 * Read-side projection of `account`. Omits infrastructure-only fields (e.g. `deletedAt`,
 * which is always null for this feature — soft delete is represented by `isActive`).
 */
export interface AccountDTO {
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
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
