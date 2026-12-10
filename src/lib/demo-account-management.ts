import { query, isDbConfigured } from '@/lib/db';
import { isDemoUser } from '@/lib/demo-user-management';
import { getUserById } from '@/lib/user-management';
import {
  getPersistedDemoAccounts,
  savePersistedDemoAccounts,
  type PersistedDemoAccount,
} from '@/lib/persistence';

const startingBalance = 2000;

async function isEligibleUser(userId: string) {
  return (await isDemoUser(userId)) || Boolean(await getUserById(userId));
}

type DemoAccountRow = {
  balance: number | string;
  positions: unknown;
  history: unknown;
  updatedAt: Date | string;
};

function parseJsonArray(value: unknown): Array<Record<string, unknown>> {
  const parsed = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(parsed)) throw new Error('Stored demo account data is invalid.');
  return parsed;
}

async function ensureDemoAccountsTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS demo_accounts (
      user_id VARCHAR(100) NOT NULL PRIMARY KEY,
      balance DECIMAL(20, 8) NOT NULL DEFAULT 2000.00000000,
      positions JSON NOT NULL,
      history JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function getDemoAccount(userId: string): Promise<{ account: PersistedDemoAccount; created: boolean } | null> {
  if (!(await isEligibleUser(userId))) return null;

  if (!isDbConfigured()) {
    const accounts = await getPersistedDemoAccounts();
    const existing = accounts.find((account) => account.userId === userId);
    if (existing) return { account: existing, created: false };

    const account: PersistedDemoAccount = {
      userId,
      balance: startingBalance,
      positions: [],
      history: [],
      updatedAt: new Date().toISOString(),
    };
    await savePersistedDemoAccounts([account, ...accounts]);
    return { account, created: true };
  }

  await ensureDemoAccountsTable();
  const existingRows = await query<{ userId: string }>(
    'SELECT user_id AS userId FROM demo_accounts WHERE user_id = ? LIMIT 1',
    [userId],
  );
  const created = existingRows.length === 0;
  await query(
    `INSERT IGNORE INTO demo_accounts (user_id, balance, positions, history) VALUES (?, ?, ?, ?)`,
    [userId, startingBalance, JSON.stringify([]), JSON.stringify([])],
  );
  const rows = await query<DemoAccountRow>(
    'SELECT balance, positions, history, updated_at AS updatedAt FROM demo_accounts WHERE user_id = ? LIMIT 1',
    [userId],
  );
  const row = rows[0];
  if (!row) throw new Error('Unable to load the demo account.');
  return {
    created,
    account: {
      userId,
      balance: Number(row.balance),
      positions: parseJsonArray(row.positions),
      history: parseJsonArray(row.history),
      updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : new Date(row.updatedAt).toISOString(),
    },
  };
}

export async function saveDemoAccount(account: PersistedDemoAccount): Promise<boolean> {
  if (!(await isEligibleUser(account.userId))) return false;
  const updatedAt = new Date().toISOString();

  if (!isDbConfigured()) {
    const accounts = await getPersistedDemoAccounts();
    const savedAccount = { ...account, updatedAt };
    const existingIndex = accounts.findIndex((entry) => entry.userId === account.userId);
    if (existingIndex < 0) {
      await savePersistedDemoAccounts([savedAccount, ...accounts]);
    } else {
      const next = [...accounts];
      next[existingIndex] = savedAccount;
      await savePersistedDemoAccounts(next);
    }
    return true;
  }

  await ensureDemoAccountsTable();
  await query(
    `INSERT INTO demo_accounts (user_id, balance, positions, history)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE balance = VALUES(balance), positions = VALUES(positions), history = VALUES(history)`,
    [account.userId, account.balance, JSON.stringify(account.positions), JSON.stringify(account.history)],
  );
  return true;
}
