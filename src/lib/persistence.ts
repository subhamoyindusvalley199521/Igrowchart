import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), '.data');

async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

async function readJsonFile<T>(fileName: string, fallback: T): Promise<T> {
  try {
    await ensureDataDir();
    const filePath = path.join(dataDir, fileName);
    const content = await readFile(filePath, 'utf8');
    return JSON.parse(content) as T;
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return fallback;
    }
    throw error;
  }
}

async function writeJsonFile<T>(fileName: string, value: T, options?: { mode: number }): Promise<void> {
  await ensureDataDir();
  const filePath = path.join(dataDir, fileName);
  await writeFile(filePath, JSON.stringify(value, null, 2), options ? { ...options, encoding: 'utf8' } : 'utf8');
}

export type PersistedUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  password?: string;
  subscriptionStatus: 'active' | 'inactive';
  details: string;
  channelLinks: Array<{ label: string; url: string }>;
  packageDetails: Record<string, unknown>;
  performanceSummary: Record<string, unknown>;
  createdAt: string;
  lastLoginAt?: string;
};

export type PersistedDemoUser = {
  id: string;
  name: string;
  address: string;
  contactNumber: string;
  email: string;
  passwordHash: string;
  createdAt: string;
};

export type PersistedDemoAccount = {
  userId: string;
  balance: number;
  positions: unknown[];
  history: unknown[];
  updatedAt: string;
};

export type PersistedTrade = {
  id: string;
  symbol: string;
  side: string;
  lots: string | number;
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  profit?: string;
  comment: string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  closeReason?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type PersistedSignal = {
  id: string;
  followerKey: string | null;
  currencyPair: string;
  direction: string | null;
  action: string;
  entryPrice: string | null;
  stopLoss: string | null;
  takeProfit: string | null;
  profit?: string | null;
  lotSize: string | number | null;
  orderType: string;
  comment: string;
  status: 'pending' | 'acknowledged' | 'failed';
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
};

export async function getPersistedUsers(): Promise<PersistedUser[]> {
  return readJsonFile<PersistedUser[]>('users.json', []);
}

export async function savePersistedUsers(users: PersistedUser[]): Promise<void> {
  await writeJsonFile('users.json', users);
}

export async function getPersistedDemoUsers(): Promise<PersistedDemoUser[]> {
  return readJsonFile<PersistedDemoUser[]>('demo-users.json', []);
}

export async function savePersistedDemoUsers(users: PersistedDemoUser[]): Promise<void> {
  await writeJsonFile('demo-users.json', users, { mode: 0o600 });
}

export async function getPersistedDemoAccounts(): Promise<PersistedDemoAccount[]> {
  return readJsonFile<PersistedDemoAccount[]>('demo-accounts.json', []);
}

export async function savePersistedDemoAccounts(accounts: PersistedDemoAccount[]): Promise<void> {
  await writeJsonFile('demo-accounts.json', accounts, { mode: 0o600 });
}

export async function getPersistedTrades(): Promise<PersistedTrade[]> {
  return readJsonFile<PersistedTrade[]>('trades.json', []);
}

export async function savePersistedTrades(trades: PersistedTrade[]): Promise<void> {
  await writeJsonFile('trades.json', trades);
}

export async function getPersistedSignals(): Promise<PersistedSignal[]> {
  return readJsonFile<PersistedSignal[]>('signals.json', []);
}

export async function savePersistedSignals(signals: PersistedSignal[]): Promise<void> {
  await writeJsonFile('signals.json', signals);
}
