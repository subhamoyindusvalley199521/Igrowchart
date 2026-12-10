import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { query, isDbConfigured } from '@/lib/db';
import {
  getPersistedDemoUsers,
  savePersistedDemoUsers,
  type PersistedDemoUser,
} from '@/lib/persistence';

type DemoUser = Omit<PersistedDemoUser, 'passwordHash'>;
type DemoUserRow = Omit<PersistedDemoUser, 'createdAt'> & { createdAt: Date | string };

export class DuplicateDemoEmailError extends Error {
  constructor() {
    super('A user with this email already exists.');
    this.name = 'DuplicateDemoEmailError';
  }
}

function hashPassword(password: string, salt = randomBytes(16).toString('hex')): Promise<string> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(`scrypt:${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, expectedHex] = storedHash.split(':');
  if (algorithm !== 'scrypt' || !salt || !expectedHex || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const actual = await hashPassword(password, salt);
  const actualHex = actual.split(':')[2];
  return timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(expectedHex, 'hex'));
}

function publicProfile(user: PersistedDemoUser): DemoUser {
  const { passwordHash: _passwordHash, ...profile } = user;
  return profile;
}

async function ensureDemoUsersTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS demo_users (
      id VARCHAR(100) NOT NULL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      address TEXT NOT NULL,
      contact_number VARCHAR(40) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash VARCHAR(180) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function createDemoUser(input: {
  name: string;
  address: string;
  contactNumber: string;
  email: string;
  password: string;
}): Promise<DemoUser> {
  const email = input.email.trim().toLowerCase();
  const passwordHash = await hashPassword(input.password);
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  if (!isDbConfigured()) {
    const users = await getPersistedDemoUsers();
    if (users.some((user) => user.email.toLowerCase() === email)) throw new DuplicateDemoEmailError();

    const user: PersistedDemoUser = {
      id,
      name: input.name.trim(),
      address: input.address.trim(),
      contactNumber: input.contactNumber.trim(),
      email,
      passwordHash,
      createdAt,
    };
    await savePersistedDemoUsers([user, ...users]);
    return publicProfile(user);
  }

  await ensureDemoUsersTable();
  try {
    await query(
      `INSERT INTO demo_users (id, name, address, contact_number, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, input.name.trim(), input.address.trim(), input.contactNumber.trim(), email, passwordHash, createdAt],
    );
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY') {
      throw new DuplicateDemoEmailError();
    }
    throw error;
  }

  return { id, name: input.name.trim(), address: input.address.trim(), contactNumber: input.contactNumber.trim(), email, createdAt };
}

export async function verifyDemoUser(emailInput: string, password: string): Promise<DemoUser | null> {
  const email = emailInput.trim().toLowerCase();

  if (!isDbConfigured()) {
    const users = await getPersistedDemoUsers();
    const user = users.find((entry) => entry.email.toLowerCase() === email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) return null;
    return publicProfile(user);
  }

  await ensureDemoUsersTable();
  const rows = await query<DemoUserRow>(`
    SELECT id, name, address, contact_number AS contactNumber, email, password_hash AS passwordHash, created_at AS createdAt
    FROM demo_users WHERE LOWER(email) = ? LIMIT 1
  `, [email]);
  const row = rows[0];
  if (!row || !(await verifyPassword(password, row.passwordHash))) return null;
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    contactNumber: row.contactNumber,
    email: row.email,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : new Date(row.createdAt).toISOString(),
  };
}

export async function isDemoUser(id: string): Promise<boolean> {
  if (!isDbConfigured()) {
    const users = await getPersistedDemoUsers();
    return users.some((user) => user.id === id);
  }

  await ensureDemoUsersTable();
  const rows = await query<{ id: string }>(
    'SELECT id FROM demo_users WHERE id = ? LIMIT 1',
    [id],
  );
  return rows.length > 0;
}
