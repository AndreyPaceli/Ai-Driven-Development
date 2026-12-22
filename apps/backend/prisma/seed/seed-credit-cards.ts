import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrismaClient } from '@prisma/client';

interface CreditCardSeedItem {
  userEmail: string;
  name: string;
  description?: string;
  brand: 'VISA' | 'MASTERCARD' | 'ELO' | 'AMEX' | 'HIPERCARD' | 'DINERS' | 'OTHER';
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

function loadCreditCards(): CreditCardSeedItem[] {
  const raw = readFileSync(join(__dirname, 'data', 'credit-cards.json'), 'utf-8');
  return JSON.parse(raw) as CreditCardSeedItem[];
}

/**
 * Seeds example credit cards linked by email (the JSON has no fixed UUIDs, since users
 * are created with random ids by `seedUsers`). Idempotent-friendly: a credit card is
 * skipped when one with the same name already exists for that user, so re-running
 * the seed does not duplicate rows. Depends on `seedUsers` having already run.
 */
export async function seedCreditCards(prisma: PrismaClient): Promise<void> {
  const creditCards = loadCreditCards();
  let created = 0;
  let skipped = 0;

  for (const item of creditCards) {
    const email = item.userEmail.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.warn(`[seed] credit-cards: user not found for email "${email}", skipping "${item.name}"`);
      skipped += 1;
      continue;
    }

    const existing = await prisma.creditCard.findFirst({
      where: { userId: user.id, name: item.name },
    });
    if (existing) {
      skipped += 1;
      continue;
    }

    await prisma.creditCard.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        name: item.name,
        description: item.description ?? null,
        brand: item.brand,
        lastFourDigits: item.lastFourDigits ?? null,
        closingDay: item.closingDay,
        dueDay: item.dueDay,
        limit: item.limit ?? null,
        color: item.color ?? null,
        icon: item.icon ?? null,
        isActive: item.isActive ?? true,
      },
    });

    created += 1;
  }

  console.log(`[seed] credit-cards: ${created} created, ${skipped} skipped`);
}
