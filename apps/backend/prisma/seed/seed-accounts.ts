import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrismaClient } from '@prisma/client';

interface AccountSeedItem {
  userEmail: string;
  name: string;
  description?: string;
  type: 'CHECKING' | 'SAVINGS' | 'CASH' | 'INVESTMENT' | 'OTHER';
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

function loadAccounts(): AccountSeedItem[] {
  const raw = readFileSync(join(__dirname, 'data', 'accounts.json'), 'utf-8');
  return JSON.parse(raw) as AccountSeedItem[];
}

/**
 * Seeds example accounts linked by email (the JSON has no fixed UUIDs, since users
 * are created with random ids by `seedUsers`). Idempotent-friendly: an account is
 * skipped when one with the same name already exists for that user, so re-running
 * the seed does not duplicate rows. Depends on `seedUsers` having already run.
 */
export async function seedAccounts(prisma: PrismaClient): Promise<void> {
  const accounts = loadAccounts();
  let created = 0;
  let skipped = 0;

  for (const item of accounts) {
    const email = item.userEmail.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.warn(`[seed] accounts: user not found for email "${email}", skipping "${item.name}"`);
      skipped += 1;
      continue;
    }

    const existing = await prisma.account.findFirst({
      where: { userId: user.id, name: item.name },
    });
    if (existing) {
      skipped += 1;
      continue;
    }

    await prisma.account.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        name: item.name,
        description: item.description ?? null,
        type: item.type,
        accountNumber: item.accountNumber ?? null,
        agency: item.agency ?? null,
        financialInstitution: item.financialInstitution ?? null,
        color: item.color ?? null,
        icon: item.icon ?? null,
        isActive: item.isActive ?? true,
      },
    });

    created += 1;
  }

  console.log(`[seed] accounts: ${created} created, ${skipped} skipped`);
}
