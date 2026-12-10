import crypto from 'node:crypto';
import { query, isDbConfigured } from '@/lib/db';
import { getPersistedUsers, savePersistedUsers, type PersistedUser } from '@/lib/persistence';

export type SubscriptionStatus = 'active' | 'inactive';

export type ChannelLink = {
  label: string;
  url: string;
};

export type PerformanceSummary = {
  day: string;
  week: string;
  month: string;
  year: string;
};

export type PackageDetails = {
  name: string;
  price: string;
  duration: string;
  startDate: string;
  renewalDate: string;
  features: string[];
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  password?: string;
  subscriptionStatus: SubscriptionStatus;
  details: string;
  channelLinks: ChannelLink[];
  packageDetails: PackageDetails;
  performanceSummary: PerformanceSummary;
  createdAt: string;
  lastLoginAt?: string;
};

function hashPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function parseChannelLinks(value: string | null | undefined): ChannelLink[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as Array<{ label?: string; url?: string }>;
    return Array.isArray(parsed)
      ? parsed.filter((link) => link?.label && link?.url).map((link) => ({ label: String(link.label), url: String(link.url) }))
      : [];
  } catch {
    return [];
  }
}

function parseJsonField<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function stringifyJsonField(value: unknown) {
  return JSON.stringify(value);
}

async function withDbFallback<T>(dbOperation: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await dbOperation();
  } catch (error) {
    console.warn('Database operation failed, using persisted storage fallback.', error);
    return fallback();
  }
}

async function ensureUserAccountColumns() {
  if (!isDbConfigured()) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS user_accounts (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        password_plaintext VARCHAR(255) DEFAULT NULL,
        subscription_status VARCHAR(32) NOT NULL DEFAULT 'inactive',
        details TEXT NULL,
        channel_links TEXT NULL,
        package_details TEXT NULL,
        performance_summary TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP NULL DEFAULT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    const existingColumns = await query<any>(`
      SELECT COUNT(*) AS count
      FROM information_schema.columns
      WHERE table_schema = DATABASE()
        AND table_name = 'user_accounts'
        AND column_name = 'password_plaintext'
    `);

    if ((existingColumns[0]?.count || 0) > 0) {
      return;
    }

    await query(`ALTER TABLE user_accounts ADD COLUMN password_plaintext VARCHAR(255) DEFAULT NULL AFTER password_hash`);
  } catch (error: any) {
    const message = error instanceof Error ? error.message : String(error);
    if (/duplicate column|already exists|doesn't exist|does not exist|Unknown column/i.test(message)) {
      return;
    }
    console.warn('Unable to ensure user account schema, continuing with persisted storage fallback.', error);
  }
}

function mapPersistedUser(row: PersistedUser): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    password: row.password || undefined,
    subscriptionStatus: row.subscriptionStatus === 'active' ? 'active' : 'inactive',
    details: row.details || '',
    channelLinks: Array.isArray(row.channelLinks) ? row.channelLinks : [],
    packageDetails: parseJsonField<PackageDetails>(JSON.stringify(row.packageDetails), { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] }),
    performanceSummary: parseJsonField<PerformanceSummary>(JSON.stringify(row.performanceSummary), { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' }),
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt || undefined,
  };
}

export async function listUsers() {
  if (!isDbConfigured()) {
    const persistedUsers = await getPersistedUsers();
    return persistedUsers.map(mapPersistedUser);
  }

  return withDbFallback(
    async () => {
      await ensureUserAccountColumns();
      const rows = await query<any>(`SELECT id, name, email, password_hash, password_plaintext, subscription_status, details, channel_links, package_details, performance_summary, created_at, last_login_at FROM user_accounts ORDER BY created_at DESC`);
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        passwordHash: row.password_hash,
        password: row.password_plaintext || undefined,
        subscriptionStatus: row.subscription_status === 'active' ? 'active' : 'inactive',
        details: row.details || '',
        channelLinks: parseChannelLinks(row.channel_links),
        packageDetails: parseJsonField<PackageDetails>(row.package_details, { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] }),
        performanceSummary: parseJsonField<PerformanceSummary>(row.performance_summary, { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' }),
        createdAt: row.created_at,
        lastLoginAt: row.last_login_at || undefined,
      })) as UserProfile[];
    },
    async () => {
      const persistedUsers = await getPersistedUsers();
      return persistedUsers.map(mapPersistedUser);
    }
  );
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  subscriptionStatus: SubscriptionStatus;
  details: string;
  channelLinks: ChannelLink[];
  packageDetails?: PackageDetails;
  performanceSummary?: PerformanceSummary;
}) {
  if (!isDbConfigured()) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const persistedUsers = await getPersistedUsers();
    const existing = persistedUsers.find((user) => user.email.toLowerCase() === normalizedEmail);
    if (existing) {
      throw new Error('A user with this email already exists.');
    }

    const user: PersistedUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(input.password),
      password: input.password,
      subscriptionStatus: input.subscriptionStatus || 'inactive',
      details: input.details.trim(),
      channelLinks: input.channelLinks.filter((link) => link.label.trim() && link.url.trim()),
      packageDetails: input.packageDetails || { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] },
      performanceSummary: input.performanceSummary || { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' },
      createdAt: new Date().toISOString(),
    };
    await savePersistedUsers([user, ...persistedUsers]);
    return mapPersistedUser(user);
  }

  return withDbFallback(
    async () => {
      await ensureUserAccountColumns();
      const normalizedEmail = input.email.trim().toLowerCase();
      const existingRows = await query<any>(`SELECT id FROM user_accounts WHERE LOWER(email) = ? LIMIT 1`, [normalizedEmail]);

      if (existingRows.length > 0) {
        throw new Error('A user with this email already exists.');
      }

      const id = crypto.randomUUID();
      const passwordHash = hashPassword(input.password);
      const passwordPlaintext = input.password;
      const channelLinks = stringifyJsonField(input.channelLinks.filter((link) => link.label.trim() && link.url.trim()));
      const packageDetails = stringifyJsonField(input.packageDetails || { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] });
      const performanceSummary = stringifyJsonField(input.performanceSummary || { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' });

      await query(
        `INSERT INTO user_accounts (id, name, email, password_hash, password_plaintext, subscription_status, details, channel_links, package_details, performance_summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [id, input.name.trim(), normalizedEmail, passwordHash, passwordPlaintext, input.subscriptionStatus || 'inactive', input.details.trim(), channelLinks, packageDetails, performanceSummary]
      );

      return {
        id,
        name: input.name.trim(),
        email: normalizedEmail,
        passwordHash,
        password: passwordPlaintext,
        subscriptionStatus: input.subscriptionStatus || 'inactive',
        details: input.details.trim(),
        channelLinks: input.channelLinks.filter((link) => link.label.trim() && link.url.trim()),
        packageDetails: input.packageDetails || { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] },
        performanceSummary: input.performanceSummary || { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' },
        createdAt: new Date().toISOString(),
      } as UserProfile;
    },
    async () => {
      const normalizedEmail = input.email.trim().toLowerCase();
      const persistedUsers = await getPersistedUsers();
      const existing = persistedUsers.find((user) => user.email.toLowerCase() === normalizedEmail);
      if (existing) {
        throw new Error('A user with this email already exists.');
      }

      const user: PersistedUser = {
        id: crypto.randomUUID(),
        name: input.name.trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(input.password),
        password: input.password,
        subscriptionStatus: input.subscriptionStatus || 'inactive',
        details: input.details.trim(),
        channelLinks: input.channelLinks.filter((link) => link.label.trim() && link.url.trim()),
        packageDetails: input.packageDetails || { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] },
        performanceSummary: input.performanceSummary || { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' },
        createdAt: new Date().toISOString(),
      };
      await savePersistedUsers([user, ...persistedUsers]);
      return mapPersistedUser(user);
    }
  );
}

export async function updateUser(id: string, input: {
  name?: string;
  email?: string;
  password?: string;
  subscriptionStatus?: SubscriptionStatus;
  details?: string;
  channelLinks?: ChannelLink[];
  packageDetails?: PackageDetails;
  performanceSummary?: PerformanceSummary;
}) {
  if (!isDbConfigured()) {
    const persistedUsers = await getPersistedUsers();
    const currentIndex = persistedUsers.findIndex((user) => user.id === id);
    if (currentIndex === -1) {
      throw new Error('User not found.');
    }

    const current = persistedUsers[currentIndex];
    const normalizedEmail = (input.email || current.email).trim().toLowerCase();
    const duplicate = persistedUsers.find((user) => user.id !== id && user.email.toLowerCase() === normalizedEmail);
    if (duplicate) {
      throw new Error('A user with this email already exists.');
    }

    const nextUser: PersistedUser = {
      ...current,
      name: input.name?.trim() || current.name,
      email: normalizedEmail,
      passwordHash: input.password ? hashPassword(input.password) : current.passwordHash,
      password: input.password ? input.password : current.password,
      subscriptionStatus: input.subscriptionStatus || current.subscriptionStatus,
      details: input.details ?? current.details,
      channelLinks: (input.channelLinks ?? current.channelLinks).filter((link) => link.label.trim() && link.url.trim()),
      packageDetails: input.packageDetails || current.packageDetails,
      performanceSummary: input.performanceSummary || current.performanceSummary,
    };

    persistedUsers[currentIndex] = nextUser;
    await savePersistedUsers(persistedUsers);
    return mapPersistedUser(nextUser);
  }

  return withDbFallback(
    async () => {
      await ensureUserAccountColumns();
      const current = await getUserById(id);
      if (!current) {
        throw new Error('User not found.');
      }

      const normalizedEmail = (input.email || current.email).trim().toLowerCase();
      const existingRows = await query<any>(`SELECT id FROM user_accounts WHERE LOWER(email) = ? AND id != ? LIMIT 1`, [normalizedEmail, id]);

      if (existingRows.length > 0) {
        throw new Error('A user with this email already exists.');
      }

      const nextName = input.name?.trim() || current.name;
      const nextDetails = input.details ?? current.details;
      const nextSubscription = input.subscriptionStatus || current.subscriptionStatus;
      const nextPasswordValue = input.password ? input.password : current.password;
      const nextPasswordHash = input.password ? hashPassword(input.password) : current.passwordHash;
      const nextChannelLinks = stringifyJsonField((input.channelLinks ?? current.channelLinks).filter((link) => link.label.trim() && link.url.trim()));
      const nextPackageDetails = stringifyJsonField(input.packageDetails || current.packageDetails);
      const nextPerformanceSummary = stringifyJsonField(input.performanceSummary || current.performanceSummary);

      await query(
        `UPDATE user_accounts SET name = ?, email = ?, password_hash = ?, password_plaintext = ?, subscription_status = ?, details = ?, channel_links = ?, package_details = ?, performance_summary = ? WHERE id = ?`,
        [nextName, normalizedEmail, nextPasswordHash, nextPasswordValue || null, nextSubscription, nextDetails, nextChannelLinks, nextPackageDetails, nextPerformanceSummary, id]
      );

      return {
        ...current,
        name: nextName,
        email: normalizedEmail,
        passwordHash: nextPasswordHash,
        password: nextPasswordValue,
        subscriptionStatus: nextSubscription,
        details: nextDetails,
        channelLinks: (input.channelLinks ?? current.channelLinks).filter((link) => link.label.trim() && link.url.trim()),
        packageDetails: input.packageDetails || current.packageDetails,
        performanceSummary: input.performanceSummary || current.performanceSummary,
      } as UserProfile;
    },
    async () => {
      const persistedUsers = await getPersistedUsers();
      const currentIndex = persistedUsers.findIndex((user) => user.id === id);
      if (currentIndex === -1) {
        throw new Error('User not found.');
      }

      const current = persistedUsers[currentIndex];
      const normalizedEmail = (input.email || current.email).trim().toLowerCase();
      const duplicate = persistedUsers.find((user) => user.id !== id && user.email.toLowerCase() === normalizedEmail);
      if (duplicate) {
        throw new Error('A user with this email already exists.');
      }

      const nextUser: PersistedUser = {
        ...current,
        name: input.name?.trim() || current.name,
        email: normalizedEmail,
        passwordHash: input.password ? hashPassword(input.password) : current.passwordHash,
        password: input.password ? input.password : current.password,
        subscriptionStatus: input.subscriptionStatus || current.subscriptionStatus,
        details: input.details ?? current.details,
        channelLinks: (input.channelLinks ?? current.channelLinks).filter((link) => link.label.trim() && link.url.trim()),
        packageDetails: input.packageDetails || current.packageDetails,
        performanceSummary: input.performanceSummary || current.performanceSummary,
      };

      persistedUsers[currentIndex] = nextUser;
      await savePersistedUsers(persistedUsers);
      return mapPersistedUser(nextUser);
    }
  );
}

export async function getUserById(id: string) {
  if (!isDbConfigured()) {
    const persistedUsers = await getPersistedUsers();
    const user = persistedUsers.find((entry) => entry.id === id);
    return user ? mapPersistedUser(user) : null;
  }

  return withDbFallback(
    async () => {
      await ensureUserAccountColumns();
      const rows = await query<any>(`SELECT id, name, email, password_hash, password_plaintext, subscription_status, details, channel_links, package_details, performance_summary, created_at, last_login_at FROM user_accounts WHERE id = ? LIMIT 1`, [id]);
      if (!rows.length) return null;

      const row = rows[0];
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        passwordHash: row.password_hash,
        password: row.password_plaintext || undefined,
        subscriptionStatus: row.subscription_status === 'active' ? 'active' : 'inactive',
        details: row.details || '',
        channelLinks: parseChannelLinks(row.channel_links),
        packageDetails: parseJsonField<PackageDetails>(row.package_details, { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] }),
        performanceSummary: parseJsonField<PerformanceSummary>(row.performance_summary, { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' }),
        createdAt: row.created_at,
        lastLoginAt: row.last_login_at || undefined,
      } as UserProfile;
    },
    async () => {
      const persistedUsers = await getPersistedUsers();
      const user = persistedUsers.find((entry) => entry.id === id);
      return user ? mapPersistedUser(user) : null;
    }
  );
}

export async function verifyUser(email: string, password: string) {
  if (!isDbConfigured()) {
    const persistedUsers = await getPersistedUsers();
    const normalizedEmail = email.trim().toLowerCase();
    const user = persistedUsers.find((entry) => entry.email.toLowerCase() === normalizedEmail);
    if (!user || user.passwordHash !== hashPassword(password)) return null;
    const updatedUser = { ...user, lastLoginAt: new Date().toISOString() };
    const index = persistedUsers.findIndex((entry) => entry.id === user.id);
    if (index !== -1) {
      persistedUsers[index] = updatedUser;
      await savePersistedUsers(persistedUsers);
    }
    return mapPersistedUser(updatedUser);
  }

  return withDbFallback(
    async () => {
      await ensureUserAccountColumns();
      const normalizedEmail = email.trim().toLowerCase();
      const rows = await query<any>(`SELECT id, name, email, password_hash, password_plaintext, subscription_status, details, channel_links, package_details, performance_summary, created_at, last_login_at FROM user_accounts WHERE LOWER(email) = ? LIMIT 1`, [normalizedEmail]);
      if (!rows.length) return null;

      const row = rows[0];
      if (row.password_hash !== hashPassword(password)) return null;

      await query(`UPDATE user_accounts SET last_login_at = NOW() WHERE id = ?`, [row.id]);

      return {
        id: row.id,
        name: row.name,
        email: row.email,
        passwordHash: row.password_hash,
        password: row.password_plaintext || undefined,
        subscriptionStatus: row.subscription_status === 'active' ? 'active' : 'inactive',
        details: row.details || '',
        channelLinks: parseChannelLinks(row.channel_links),
        packageDetails: parseJsonField<PackageDetails>(row.package_details, { name: 'Standard', price: '₹0', duration: 'N/A', startDate: '', renewalDate: '', features: [] }),
        performanceSummary: parseJsonField<PerformanceSummary>(row.performance_summary, { day: '+0.00%', week: '+0.00%', month: '+0.00%', year: '+0.00%' }),
        createdAt: row.created_at,
        lastLoginAt: new Date().toISOString(),
      } as UserProfile;
    },
    async () => {
      const persistedUsers = await getPersistedUsers();
      const normalizedEmail = email.trim().toLowerCase();
      const user = persistedUsers.find((entry) => entry.email.toLowerCase() === normalizedEmail);
      if (!user || user.passwordHash !== hashPassword(password)) return null;
      const updatedUser = { ...user, lastLoginAt: new Date().toISOString() };
      const index = persistedUsers.findIndex((entry) => entry.id === user.id);
      if (index !== -1) {
        persistedUsers[index] = updatedUser;
        await savePersistedUsers(persistedUsers);
      }
      return mapPersistedUser(updatedUser);
    }
  );
}

export function serializeUser(user: UserProfile, includePassword = false) {
  const { passwordHash, password, ...rest } = user;
  return {
    ...rest,
    ...(includePassword ? { password } : {}),
    passwordStatus: passwordHash ? 'Set' : 'Not set',
  };
}
