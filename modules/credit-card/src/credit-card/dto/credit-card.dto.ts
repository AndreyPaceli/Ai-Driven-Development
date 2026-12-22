import { CreditCardBrand } from '../model';

/**
 * Read-side projection of `credit-card`. Omits infrastructure-only fields (e.g.
 * `deletedAt`, always null — deletion is physical/permanent, not soft delete).
 */
export interface CreditCardDTO {
  id: string;
  userId: string;
  name: string;
  description?: string;
  brand: CreditCardBrand;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
