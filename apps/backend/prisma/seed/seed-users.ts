import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';

interface UserSeedItem {
  name: string;
  email: string;
  avatarUrl?: string;
}

const DEFAULT_PASSWORD = '#Senha123';
const SALT_ROUNDS = 10;

function loadUsers(): UserSeedItem[] {
  const raw = readFileSync(join(__dirname, 'data', 'users.json'), 'utf-8');
  return JSON.parse(raw) as UserSeedItem[];
}

/**
 * Seeds the user base with 80 users, each holding an encrypted `#Senha123`
 * password. Idempotent-friendly: users whose email already exists are skipped,
 * so re-running the seed does not duplicate rows.
 */
export async function seedUsers(prisma: PrismaClient): Promise<void> {
  const users = loadUsers();
  let created = 0;

  for (const item of users) {
    const email = item.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      continue;
    }

    const hash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);

    await prisma.user.create({
      data: {
        id: randomUUID(),
        name: item.name,
        email,
        avatarUrl: item.avatarUrl ?? null,
        password: {
          create: {
            id: randomUUID(),
            value: hash,
          },
        },
      },
    });

    created += 1;
  }

  console.log(`[seed] users: ${created} created, ${users.length - created} skipped`);
}
